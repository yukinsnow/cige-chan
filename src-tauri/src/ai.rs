use std::{collections::HashMap, sync::{Mutex, OnceLock}, time::Duration};
use tokio::sync::oneshot;

#[derive(Default)]
pub struct Requests(Mutex<HashMap<String, oneshot::Sender<()>>>);

#[derive(serde::Serialize)]
pub struct Reply {
    status: u16,
    text: String,
}

fn network_error(error: reqwest::Error) -> String {
    if error.is_timeout() { return "timeout".into(); }
    let error = error.without_url();
    let mut message = error.to_string();
    let mut cause = std::error::Error::source(&error);
    while let Some(err) = cause {
        message.push_str(&format!(": {err}"));
        cause = err.source();
    }
    message
}

fn client() -> Result<&'static reqwest::Client, String> {
    static CLIENT: OnceLock<reqwest::Client> = OnceLock::new();
    if let Some(c) = CLIENT.get() { return Ok(c); }
    let c = reqwest::Client::builder()
        .redirect(reqwest::redirect::Policy::none())
        .connect_timeout(Duration::from_secs(30))
        .pool_idle_timeout(Duration::from_secs(90))
        .build().map_err(network_error)?;
    Ok(CLIENT.get_or_init(|| c))
}

async fn wait_data<T>(idle: Duration, task: impl std::future::Future<Output = Result<T, reqwest::Error>>) -> Result<T, String> {
    tokio::time::timeout(idle, task).await.map_err(|_| "timeout".to_owned())?.map_err(network_error)
}

async fn send(url: String, key: String, body: String, idle: Duration) -> Result<Reply, String> {
    let url = reqwest::Url::parse(&url).map_err(|_| "invalid URL")?;
    if !matches!(url.scheme(), "http" | "https") || !url.username().is_empty()
        || url.password().is_some() || !url.path().ends_with("/chat/completions") {
        return Err("invalid chat endpoint".into());
    }
    let request = client()?.post(url).bearer_auth(key)
        .header(reqwest::header::CONTENT_TYPE, "application/json")
        .body(body);
    let mut response = wait_data(idle, request.send()).await?;
    let status = response.status().as_u16();
    let mut data = Vec::new();
    while let Some(chunk) = wait_data(idle, response.chunk()).await? {
        if data.len() + chunk.len() > 8 * 1024 * 1024 { return Err("response too large".into()); }
        data.extend_from_slice(&chunk);
        if data.ends_with(b"data: [DONE]\n\n") || data.ends_with(b"data: [DONE]\r\n\r\n") { break; }
    }
    Ok(Reply { status, text: String::from_utf8_lossy(&data).into_owned() })
}

#[tauri::command]
pub async fn ai_chat(requests: tauri::State<'_, Requests>, id: String, url: String, key: String, body: String, idle_ms: u64) -> Result<Reply, String> {
    let (tx, rx) = oneshot::channel();
    requests.0.lock().unwrap().insert(id.clone(), tx);
    let result = tokio::select! {
        _ = rx => Err("cancelled".into()),
        result = send(url, key, body, Duration::from_millis(idle_ms.clamp(1, 600_000))) => result,
        _ = tokio::time::sleep(Duration::from_secs(1800)) => Err("timeout".into()),
    };
    requests.0.lock().unwrap().remove(&id);
    result
}

#[tauri::command]
pub fn ai_cancel(requests: tauri::State<'_, Requests>, id: String) {
    if let Some(tx) = requests.0.lock().unwrap().remove(&id) { let _ = tx.send(()); }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::{io::{Read, Write}, net::TcpListener};

    #[test]
    fn delayed_chunks_reset_idle_timer() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}/v1/chat/completions", listener.local_addr().unwrap());
        let server = std::thread::spawn(move || {
            let (mut socket, _) = listener.accept().unwrap();
            socket.set_read_timeout(Some(Duration::from_secs(3))).unwrap();
            let mut request = Vec::new();
            while !request.ends_with(b"\r\n\r\n{}") {
                let mut buf = [0; 1024];
                let n = socket.read(&mut buf).unwrap();
                assert!(n > 0);
                request.extend_from_slice(&buf[..n]);
            }
            socket.write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 4\r\nConnection: close\r\n\r\n").unwrap();
            for b in b"test" {
                std::thread::sleep(Duration::from_millis(100));
                socket.write_all(&[*b]).unwrap();
            }
        });
        let reply = tauri::async_runtime::block_on(send(url, "test-only".into(), "{}".into(), Duration::from_millis(300))).unwrap();
        assert_eq!(reply.text, "test");
        server.join().unwrap();
    }

    #[test]
    fn local_chat_without_cors_headers() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}/v1/chat/completions", listener.local_addr().unwrap());
        let server = std::thread::spawn(move || {
            let (mut socket, _) = listener.accept().unwrap();
            socket.set_read_timeout(Some(Duration::from_secs(5))).unwrap();
            let mut bytes = Vec::new();
            while !bytes.ends_with(b"\r\n\r\n{}") {
                let mut chunk = [0; 1024];
                let size = socket.read(&mut chunk).unwrap();
                assert!(size > 0);
                bytes.extend_from_slice(&chunk[..size]);
            }
            let request = String::from_utf8(bytes).unwrap().to_lowercase();
            assert!(request.starts_with("post /v1/chat/completions "));
            assert!(request.contains("authorization: bearer test-only"));
            socket.write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\n{}").unwrap();
        });
        let reply = tauri::async_runtime::block_on(send(url, "test-only".into(), "{}".into(), Duration::from_secs(3))).unwrap();
        assert_eq!(reply.status, 200);
        assert_eq!(reply.text, "{}");
        server.join().unwrap();
    }
}
