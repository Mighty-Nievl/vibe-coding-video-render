<script setup lang="ts">
const {
  jobs, loadingJobs, filteredJobs, visibleJobs, visibleJobsCount, showMoreJobs,
  jobsError, search, refreshJobs, openJob, badgeClass, badgeText, elapsed, toggleJob, deleteJob,
  jobProgress, jobSteps, jobFailure, stepDuration, stepIcon, activeTab,
  statusFilter, sortOrder, retry, busy,
} = useDashboard()

const filters = [
  { id: 'all', label: 'Semua' },
  { id: 'running', label: 'Berjalan' },
  { id: 'done', label: 'Selesai' },
  { id: 'failed', label: 'Gagal' },
] as const
</script>

<template>
  <div class="card full" data-tab="jobs">
    <div class="section-head">
      <h2>Job terakhir <span class="count">{{ filteredJobs.length }}</span></h2>
      <div class="job-tools">
        <input v-model="search" class="search" aria-label="Cari judul atau id job" placeholder="Cari judul / id..." />
        <button class="icon-btn" type="button" title="Muat ulang job" aria-label="Muat ulang job" @click="refreshJobs">↻</button>
      </div>
    </div>
    <div class="filter-row" role="group" aria-label="Filter status job">
      <button
        v-for="f in filters" :key="f.id" class="chip"
        :class="{ active: statusFilter === f.id }"
        :aria-pressed="statusFilter === f.id" @click="statusFilter = f.id"
      >{{ f.label }}</button>
      <button class="chip sort" :aria-pressed="sortOrder === 'oldest'" @click="sortOrder = sortOrder === 'newest' ? 'oldest' : 'newest'">
        {{ sortOrder === 'newest' ? '↓ Terbaru' : '↑ Terlama' }}
      </button>
    </div>
    <p v-if="jobsError" class="status err-text">{{ jobsError }}</p>
    <div v-if="loadingJobs">
      <div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>
    </div>
    <TransitionGroup v-else name="list" tag="ul">
      <li
        v-for="(job, i) in visibleJobs" :key="job.id" class="job-item"
        :style="{ transitionDelay: (i * 45) + 'ms' }"
      >
        <button
          class="acc-head" @click="toggleJob(job.id)"
          :aria-expanded="openJob === job.id" :aria-controls="`job-detail-${job.id}`"
        >
          <span class="chev" :class="{ open: openJob === job.id }">›</span>
          <span class="acc-title">
            <span class="title"><span class="title-text">{{ job.title || 'Tanpa judul' }}</span> <span :class="badgeClass(job)">{{ badgeText(job) }}</span></span>
            <span class="meta">{{ job.id }} · {{ new Date(job.created_at).toLocaleString('id-ID') }}</span>
          </span>
          <span class="acc-actions">
            <a :href="job.html_url" target="_blank" rel="noopener" @click.stop>GitHub ↗</a>
            <button class="icon-btn danger" title="Hapus job" @click.stop="deleteJob(job.id)">✕</button>
          </span>
        </button>
        <div
          :id="`job-detail-${job.id}`" class="acc-wrap"
          :class="{ open: openJob === job.id }" :inert="openJob !== job.id"
        >
          <div class="acc-inner">
            <div class="acc-body">
              <div class="acc-line">
                <div class="progress acc-progress" :class="{ running: job.status !== 'completed' }">
                  <div class="progress-fill" :style="{ '--value': jobProgress(job) }"></div>
                </div>
                <span class="acc-pct">{{ jobProgress(job) }}%</span>
              </div>
              <div class="acc-meta">
                <span>Berjalan <b>{{ elapsed(job) }}</b></span>
                <span>{{ job.steps?.length || 0 }} langkah workflow</span>
              </div>
              <p v-if="jobFailure(job)" class="status err-text">Gagal: {{ jobFailure(job) }}</p>
              <div v-if="job.steps?.length" class="acc-step-list">
                <div
                  v-for="(s, si) in job.steps" :key="si" class="acc-step-row"
                  :class="{ done: s.status === 'completed', running: s.status === 'in_progress' }"
                >
                  <span class="step-icon">{{ stepIcon(s) }}</span>
                  <span class="step-name">{{ s.name }}</span>
                  <span class="step-time">{{ stepDuration(s) }}</span>
                  <span class="step-state">{{ s.status === 'completed' ? (s.conclusion || 'done') : s.status }}</span>
                </div>
              </div>
              <div v-else class="acc-steps">
                <span
                  v-for="(s, si) in jobSteps(job)" :key="s.label" class="acc-step"
                  :class="{ on: s.on, active: si === 1 && job.status === 'in_progress' }"
                >
                  <i class="step-dot"></i>{{ s.label }}
                </span>
              </div>
              <p class="status acc-naskah">{{ job.naskah || 'Tidak ada naskah tersimpan.' }}</p>
              <div class="panel-actions">
                <span v-if="job.aspect" class="meta">{{ job.aspect }} · {{ job.duration }}s · {{ job.style }} · {{ job.voice }}</span>
                <button v-if="job.status === 'completed'" class="icon-btn retry-btn" :disabled="busy" @click="retry(job)">
                  ↻ Ulangi
                </button>
              </div>
            </div>
          </div>
        </div>
      </li>
      <li v-if="!filteredJobs.length" key="empty" class="empty-state">
        <p class="empty">Belum ada job yang cocok.</p>
        <button class="more-btn" type="button" @click="activeTab = 'generate'">Buat video →</button>
      </li>
    </TransitionGroup>
    <button v-if="visibleJobsCount < filteredJobs.length" class="more-btn" @click="showMoreJobs">
      Tampilkan {{ Math.min(20, filteredJobs.length - visibleJobsCount) }} job lagi
    </button>
  </div>
</template>
