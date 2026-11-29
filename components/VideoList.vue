<script setup lang="ts">
const {
  videos, featured, filteredVideos, videoSearch, videoSort, jobs,
  activeTab, openPreview, deleteVideo,
  videoCursor, loadingMore, loadMoreVideos, videosError,
} = useDashboard()

function humanSize(bytes?: number | null) {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function videoLabel(v: any) {
  const job = jobs.value.find(j => j.video_key === v.key || String(j.id) === String(v.id))
  return job?.title || v.name || v.id
}
</script>

<template>
  <div class="card full" data-tab="videos">
    <div class="section-head">
      <h2>Video siap <span class="count">{{ videos.length + (featured ? 1 : 0) }}</span></h2>
      <div class="job-tools">
        <input v-model="videoSearch" class="search" aria-label="Cari video" placeholder="Cari nama / id..." />
        <select v-model="videoSort" class="sort-select" aria-label="Urutkan video">
          <option value="newest">↓ Terbaru</option>
          <option value="oldest">↑ Terlama</option>
          <option value="size">↓ Terbesar</option>
        </select>
      </div>
    </div>
    <p v-if="videosError" class="status err-text">{{ videosError }}</p>

    <div v-if="featured" class="video-group">
      <h3 class="group-label">Contoh <span class="count">1</span></h3>
      <ul>
        <li>
          <div class="row">
            <div>
              <div class="title">{{ featured.name || featured.id }}</div>
              <div class="meta">Video statis · {{ humanSize(featured.size) }}</div>
            </div>
            <span class="video-actions">
              <button class="preview-btn" @click="openPreview({ key: featured.key, id: featured.id, url: featured.url })">▷ Preview</button>
              <a :href="featured.url" download>Download ↓</a>
            </span>
          </div>
        </li>
      </ul>
    </div>

    <div v-if="filteredVideos.length" class="video-group">
      <h3 class="group-label">Dari render kamu <span class="count">{{ filteredVideos.length }}</span></h3>
      <ul>
        <li v-for="v in filteredVideos" :key="v.key">
          <div class="row">
            <div>
              <div class="title">{{ videoLabel(v) }}</div>
              <div class="meta">
                {{ v.created_at ? new Date(v.created_at).toLocaleString('id-ID') : 'Tersimpan' }}
                <span v-if="v.size"> · MP4 · {{ humanSize(v.size) }}</span>
              </div>
            </div>
            <span class="video-actions">
              <button class="preview-btn" @click="openPreview({ key: v.key, id: v.id })">▷ Preview</button>
              <a :href="`/api/download?key=${encodeURIComponent(v.key)}`" download>Download ↓</a>
              <button class="icon-btn danger" title="Hapus video" @click="deleteVideo(v.key)">✕</button>
            </span>
          </div>
        </li>
      </ul>
    </div>

    <div v-if="!videos.length && !featured" class="empty-state">
      <p class="empty">Belum ada video tersimpan.</p>
      <button class="more-btn" type="button" @click="activeTab = 'generate'">Buat video pertama →</button>
    </div>
    <button v-if="videoCursor" class="more-btn" :disabled="loadingMore" @click="loadMoreVideos">
      {{ loadingMore ? 'Memuat...' : 'Muat lebih banyak' }}
    </button>
  </div>
</template>
