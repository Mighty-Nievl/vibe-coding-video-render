<script setup lang="ts">
const {
  title, naskah, formError, status, busy, uploading, options,
  assets, selectedAssets, assetsError, uploadStatuses, submit, uploadAsset, toggleAsset, deleteAsset,
} = useDashboard()

const MAX = 20_000
const aspects = ['16:9', '9:16', '1:1', '4:5']
const styles = ['cinematic', 'minimal', 'tech', 'story', 'pixel', 'pastel-kids', 'dark-cyber', 'minimal-clean']
const voices = [
  { value: 'id-ID', label: 'Otomatis (id-ID)' },
  { value: 'pria_1', label: 'Pria 1' },
  { value: 'pria_2', label: 'Pria 2' },
  { value: 'wanita_1', label: 'Wanita 1' },
  { value: 'wanita_2', label: 'Wanita 2' },
  { value: 'wanita_3', label: 'Wanita 3' },
  { value: 'en-US', label: 'English (en-US)' },
  { value: 'none', label: 'Tanpa suara' },
]
const templates = ['explainer', 'showcase', 'list', 'custom', 'cartoon']
const llmUrl = ref('')
const llmKey = ref('')
const llmModel = ref('')

function onSubmit() {
  submit({
    url: llmUrl.value.trim(),
    key: llmKey.value.trim(),
    model: llmModel.value.trim(),
  })
}

function onFiles(event: Event) {
  const input = event.target as HTMLInputElement
  for (const file of Array.from(input.files || [])) uploadAsset(file)
  input.value = ''
}
</script>

<template>
  <div class="card form-card" data-tab="generate">
    <h2>Buat video baru</h2>
    <p class="option-note">
      <span class="badge">props aktif</span>
      Aspect, durasi, gaya, template, voiceover, dan naskah diteruskan ke Remotion sebagai input props.
    </p>
    <form @submit.prevent="onSubmit">
      <label for="title">Judul</label>
      <input id="title" v-model="title" maxlength="120" placeholder="Judul video" />

      <div class="form-row">
        <div>
          <label for="aspect">Aspect ratio</label>
          <select id="aspect" v-model="options.aspect">
            <option v-for="a in aspects" :key="a" :value="a">{{ a }}</option>
          </select>
        </div>
        <div>
          <label for="duration">Durasi (detik)</label>
          <input id="duration" v-model.number="options.duration" type="number" min="5" max="300" />
        </div>
      </div>

      <div class="form-row">
        <div>
          <label for="style">Gaya visual</label>
          <select id="style" v-model="options.style">
            <option v-for="s in styles" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>
        <div>
          <label for="template">Template</label>
          <select id="template" v-model="options.template">
            <option v-for="t in templates" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>
      </div>

      <label for="voice">Voiceover</label>
      <select id="voice" v-model="options.voice">
        <option v-for="v in voices" :key="v.value" :value="v.value">{{ v.label }}</option>
      </select>
      <p class="hint">Naskah dipecah otomatis per scene dan dipakai sebagai caption sekaligus narasi. Pilih <code>none</code> untuk video tanpa suara.</p>

      <label for="naskah">Naskah narasi</label>
      <textarea
        id="naskah" v-model="naskah" :maxlength="MAX"
        placeholder="Tulis naskah di sini..."
      ></textarea>
      <div class="char-count">{{ naskah.length }} / {{ MAX }}</div>

      <div class="assets">
        <label for="asset-file">Aset (gambar / audio, maks 25 MB per file)</label>
        <input id="asset-file" type="file" accept="image/*,audio/*,.png,.jpg,.jpeg,.webp,.mp3,.wav,.m4a" multiple @change="onFiles" />
        <div v-if="uploadStatuses.length" class="upload-statuses">
          <span v-for="(u, i) in uploadStatuses" :key="i" class="upload-item" :class="u.state">
            {{ u.state === 'uploading' ? '◌' : u.state === 'done' ? '✓' : '✕' }} {{ u.name }}
          </span>
        </div>
        <p v-if="assetsError" class="status err-text">{{ assetsError }}</p>
        <div v-if="assets.length" class="asset-list">
          <span v-for="a in assets" :key="a.key" class="asset-item">
            <button
              type="button" class="asset-chip"
              :class="{ picked: selectedAssets.includes(a.key) }"
              :aria-pressed="selectedAssets.includes(a.key)"
              @click="toggleAsset(a.key)"
            >
              {{ selectedAssets.includes(a.key) ? '✓ ' : '＋ ' }}{{ a.name || a.id }}
            </button>
            <button type="button" class="icon-btn danger" title="Hapus aset" @click="deleteAsset(a.key)">✕</button>
          </span>
        </div>
        <p v-if="selectedAssets.length" class="status">{{ selectedAssets.length }} aset dipakai.</p>
      </div>

      <details class="llm-config">
        <summary>Pemecah naskah (opsional)</summary>
        <label for="llm-url">Endpoint chat/completions</label>
        <input id="llm-url" v-model="llmUrl" placeholder="https://.../v1/chat/completions" />
        <label for="llm-model">Model</label>
        <input id="llm-model" v-model="llmModel" placeholder="default" />
        <label for="llm-key">API key (opsional)</label>
        <input id="llm-key" v-model="llmKey" type="password" autocomplete="off" />
        <p class="hint">Kosongkan untuk memakai `CUSTOM_LLM_*` di server, lalu fallback heuristic.</p>
      </details>

      <p v-if="formError" class="status err-text">{{ formError }}</p>
      <button type="submit" class="btn" :disabled="busy || uploading">
        <span v-if="busy" class="spinner"></span>
        {{ busy ? 'Mengirim...' : 'Generate video' }}
      </button>
    </form>
    <BrowserPreview
      :title="title"
      :naskah="naskah"
      :visual-style="options.style"
      :aspect="options.aspect"
      :duration="options.duration"
      :template="options.template"
    />
    <div class="status">{{ status }}</div>
  </div>
</template>
