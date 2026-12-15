<script setup>
import { ref, computed, watch, nextTick } from 'vue';
import Icon from './Icon.vue';
import { ChevronDown, Check } from 'lucide';

const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  options: { type: Array, default: () => [] },
  disabled: Boolean,
});
const emit = defineEmits(['update:modelValue']);
const open = ref(false);
const trigger = ref(null);
const box = ref(null);
const label = computed(() => props.options.find(o => o.v === props.modelValue)?.label ?? '');

function position(){
  const button = trigger.value, list = box.value;
  if(!button || !list) return;
  const r = button.getBoundingClientRect();
  const body = button.closest('.cbody')?.getBoundingClientRect();
  if(!r.width || (body && (r.bottom <= body.top || r.top >= body.bottom))){ open.value = false; return; }
  const view = window.visualViewport;
  const x = (view?.offsetLeft ?? 0) + 10, y = (view?.offsetTop ?? 0) + 10;
  const width = (view?.width ?? innerWidth) - 20;
  const bottom = y + (view?.height ?? innerHeight) - 20;
  const w = Math.min(width, Math.max(240, r.width));
  list.style.width = `${w}px`;
  list.style.left = `${Math.max(x,Math.min(r.left,x+width-w))}px`;
  const above = r.top - y - 6, below = bottom - r.bottom - 6;
  const up = below < Math.min(260,list.scrollHeight+2) && above > below;
  list.style.maxHeight = `${Math.max(0,Math.min(260,up ? above : below))}px`;
  list.style.top = `${up ? r.top - 6 - list.offsetHeight : r.bottom + 6}px`;
}

// 只滚动列表，scrollIntoView 会连带滚动弹窗正文。
function reveal(){
  const list = box.value, item = list?.querySelector('.on');
  if(!item) return;
  const end = item.offsetTop + item.offsetHeight + 6;
  if(item.offsetTop < list.scrollTop + 6) list.scrollTop = item.offsetTop - 6;
  else if(end > list.scrollTop + list.clientHeight) list.scrollTop = end - list.clientHeight;
}
function pick(o){
  emit('update:modelValue', o.v);
  open.value = false;
  trigger.value?.focus({preventScroll:true});
}
function key(e){
  if(e.key === 'Escape' && open.value){ e.stopPropagation(); open.value = false; }
  if(e.key === 'Tab') open.value = false;
  if(e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault();
  const i = props.options.findIndex(o => o.v === props.modelValue);
  const next = props.options[Math.max(0,Math.min(props.options.length-1,i+(e.key === 'ArrowDown'?1:-1)))];
  if(next) emit('update:modelValue',next.v);
  nextTick(reveal);
}
function away(e){
  if(!box.value?.contains(e.target) && !trigger.value?.contains(e.target)) open.value = false;
}
watch(() => props.disabled, disabled => { if(disabled) open.value = false; });
watch(open, (shown, _, cleanup) => {
  if(!shown) return;
  const listeners = [
    [document,'pointerdown',away], [document,'keydown',keyEscape],
    [document,'scroll',scroll], [window,'resize',position],
    [window.visualViewport,'resize',position], [window.visualViewport,'scroll',position],
  ];
  function scroll(e){ if(e.target !== box.value) position(); }
  function keyEscape(e){ if(e.key === 'Escape'){ e.stopPropagation(); open.value = false; trigger.value?.focus({preventScroll:true}); } }
  for(const [target,event,fn] of listeners) target?.addEventListener(event,fn,true);
  const observer = new ResizeObserver(position);
  observer.observe(trigger.value);
  cleanup(() => {
    observer.disconnect();
    for(const [target,event,fn] of listeners) target?.removeEventListener(event,fn,true);
  });
  position(); reveal();
}, {flush:'post'});
</script>

<template>
  <span class="sel-wrap">
    <button ref="trigger" class="sel-btn" :disabled="disabled" :aria-expanded="open" aria-haspopup="listbox" @click.stop="open = !open" @keydown="key">
      <span class="sel-val">{{ label }}</span>
      <Icon :node="ChevronDown" :size="13" class="car" :class="{ up: open }" />
    </button>
    <Teleport to="body">
      <div v-if="open" ref="box" role="listbox" class="menu sel-list show" @click.stop>
        <button v-for="o in options" :key="o.v" role="option" tabindex="-1" :aria-selected="o.v === modelValue" :class="{ on: o.v === modelValue }" @mousedown.prevent @click="pick(o)">
          <span>{{ o.label }}</span>
          <Icon v-if="o.v === modelValue" :node="Check" :size="14" />
        </button>
      </div>
    </Teleport>
  </span>
</template>
