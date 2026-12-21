<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { clamp, COLORS, ERASER, GRID, INK, inkOf, type Stroke } from './sketch';

/** Une feuille carrée. Modifiable, elle suit le doigt ; sinon elle montre un dessin reçu. */
const props = defineProps<{ strokes: Stroke[]; editable?: boolean; color?: number }>();
const emit = defineEmits<{ 'update:strokes': [strokes: Stroke[]] }>();

const canvas = ref<HTMLCanvasElement>();
let current: Stroke[] = props.strokes;
let drawing = false;

function render() {
  const el = canvas.value;
  if (!el) return;
  const size = el.clientWidth * devicePixelRatio;
  if (el.width !== size) el.width = el.height = size;
  const ctx = el.getContext('2d')!;
  const cell = size / GRID;
  ctx.clearRect(0, 0, size, size);
  // Les couleurs viennent des tokens, via les variables CSS de la feuille.
  const style = getComputedStyle(el);
  const colors = Array.from({ length: COLORS }, (_, i) => style.getPropertyValue(`--c${i}`).trim());
  ctx.lineCap = ctx.lineJoin = 'round';
  const at = (v: number) => (v + 0.5) * cell;
  for (const { color, points: stroke } of current) {
    ctx.strokeStyle = ctx.fillStyle = colors[color]!;
    ctx.lineWidth = cell * (color === ERASER ? 5 : 1.3);
    const [[x0, y0]] = stroke as [[number, number]];
    ctx.beginPath();
    if (stroke.length === 1) { ctx.arc(at(x0), at(y0), ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill(); continue; }
    ctx.moveTo(at(x0), at(y0));
    // Courbe passant par le milieu des segments : un tracé lisse malgré la grille.
    for (let i = 1; i < stroke.length - 1; i++) {
      const [x, y] = stroke[i]!; const [nx, ny] = stroke[i + 1]!;
      ctx.quadraticCurveTo(at(x), at(y), at((x + nx) / 2), at((y + ny) / 2));
    }
    const [lx, ly] = stroke.at(-1)!;
    ctx.lineTo(at(lx), at(ly));
    ctx.stroke();
  }
}

let frame = 0;
const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(render); };
watch(() => props.strokes, strokes => { current = strokes; schedule(); });
onMounted(() => { render(); addEventListener('resize', schedule); });
onUnmounted(() => { cancelAnimationFrame(frame); removeEventListener('resize', schedule); });

function pointOf(event: PointerEvent): [number, number] {
  const box = canvas.value!.getBoundingClientRect();
  return [clamp(((event.clientX - box.left) / box.width) * GRID - 0.5), clamp(((event.clientY - box.top) / box.height) * GRID - 0.5)];
}

function down(event: PointerEvent) {
  if (!props.editable || inkOf(current) + 3 > INK) return;
  canvas.value!.setPointerCapture(event.pointerId);
  drawing = true;
  current = [...current, { color: props.color ?? 0, points: [pointOf(event)] }];
  emit('update:strokes', current);
}

function move(event: PointerEvent) {
  if (!drawing || inkOf(current) + 2 > INK) return;
  const point = pointOf(event);
  const stroke = current.at(-1)!;
  const [x, y] = stroke.points.at(-1)!;
  if (Math.hypot(point[0] - x, point[1] - y) < 1.5) return; // moins de points, plus d'encre
  current = [...current.slice(0, -1), { ...stroke, points: [...stroke.points, point] }];
  emit('update:strokes', current);
}

const up = () => { drawing = false; };
</script>

<template>
  <canvas
    ref="canvas" class="sheet" :class="{ editable }"
    @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up"
  />
</template>

<style scoped lang="scss">
.sheet { display: block; width: 100%; aspect-ratio: 1; border: 3px solid $ink; border-radius: 12px; background: $paper;
  // Dans l'ordre de la palette. La dernière, la gomme, repeint en papier.
  --c0: #{$ink}; --c1: #{$tomato}; --c2: #{$blue}; --c3: #{$sun}; --c4: #{$purple}; --c5: #{$paper};
}
.editable {
  // Assez petite pour garder la palette et les boutons sous le pouce, sans défiler.
  width: min(100%, 100svh - 360px);
  margin: 0 auto;
  touch-action: none;
  cursor: crosshair;
}
</style>
