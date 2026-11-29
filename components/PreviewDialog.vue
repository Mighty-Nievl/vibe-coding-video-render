<script setup lang="ts">
const { previewVideo, dialogEl, closePreview } = useDashboard()
</script>

<template>
  <dialog
    ref="dialogEl" id="preview-dialog" closedby="any"
    aria-labelledby="preview-title" @close="previewVideo = null"
  >
    <div v-if="previewVideo" class="modal">
      <div class="modal-head">
        <span id="preview-title" class="title">{{ previewVideo.id }}</span>
        <button class="icon-btn" title="Tutup" @click="closePreview">✕</button>
      </div>
      <video
        class="modal-video"
        :src="previewVideo.url || `/api/preview?key=${encodeURIComponent(previewVideo.key)}`"
        controls playsinline preload="metadata" autofocus
      ></video>
      <div class="modal-foot">
        <a v-if="previewVideo.url" :href="previewVideo.url" download>Download MP4 ↓</a>
        <a v-else :href="`/api/download?key=${encodeURIComponent(previewVideo.key)}`" download>
          Download MP4 ↓
        </a>
      </div>
    </div>
  </dialog>
</template>
