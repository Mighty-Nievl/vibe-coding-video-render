<script setup lang="ts">
import {
  settings, settingsError, settingsBusy, testBusy, testResult,
  loadSettings, saveSettings, testProvider,
} from '~/composables/useSettings'

const WORKERS_URL = 'https://vd-llm-proxy.rezalh.workers.dev/v1'
const WORKERS_MODEL = '@cf/meta/llama-3.1-8b-instruct-fast'

const form = reactive({
  enabled: true,
  url: '',
  model: '',
  key: '',
  timeoutMs: 30_000,
  maxTokens: 1024,
})
const showKey = ref(false)

watch(settings, (value) => {
  if (!value) return
  form.enabled = value.enabled
  form.url = value.url
  form.model = value.model
  form.key = ''
  form.timeoutMs = value.timeoutMs
  form.maxTokens = value.maxTokens
}, {immediate: true})

onMounted(loadSettings)

function usePreset(preset: string) {
  form.enabled = preset !== 'off'
  if (preset === 'workers-ai') {
    form.url = WORKERS_URL
    form.model = WORKERS_MODEL
  } else if (preset === 'custom') {
    form.url = ''
    form.model = ''
  }
}

const statusTone = computed(() => {
  if (!settings.value) return 'muted'
  return settings.value.enabled && settings.value.url ? 'ok' : 'muted'
})
const statusLabel = computed(() => {
  if (!settings.value) return 'Memuat...'
  if (!settings.value.enabled || !settings.value.url) return 'Heuristik lokal'
  return settings.value.source === 'settings' ? 'Tersimpan' : 'Secret server'
})
</script>

<template>
  <div class="card full settings-card" data-tab="settings">
    <div class="settings-head">
      <div>
        <h2>Pengaturan</h2>
        <p class="option-note">
          Konfigurasi pemecah naskah dipakai semua generate. Tersimpan di server, bukan di browser.
        </p>
      </div>
      <span class="badge" :class="statusTone">{{ statusLabel }}</span>
    </div>

    <section class="settings-section">
      <div class="section-title">
        <h3>Pemecah naskah</h3>
        <span class="section-hint">LLM mengubah naskah bebas menjadi scene Remotion.</span>
      </div>

      <div class="preset-row" role="group" aria-label="Preset provider">
        <button type="button" class="preset" :class="{active: form.enabled && form.url === WORKERS_URL}"
          @click="usePreset('workers-ai')">Workers AI <small>cepat · gratis</small></button>
        <button type="button" class="preset" :class="{active: form.enabled && form.url !== WORKERS_URL && form.url}"
          @click="usePreset('custom')">Custom <small>endpoint sendiri</small></button>
        <button type="button" class="preset" :class="{active: !form.enabled}"
          @click="usePreset('off')">Nonaktif <small>heuristik lokal</small></button>
      </div>

      <div v-if="form.enabled" class="settings-form">
        <label for="set-url">Endpoint chat/completions</label>
        <input id="set-url" v-model="form.url" placeholder="https://.../v1" spellcheck="false" />
        <p class="field-hint">Akhiran <code>/v1</code> atau <code>/v1/chat/completions</code> keduanya diterima.</p>

        <div class="form-row">
          <div>
            <label for="set-model">Model</label>
            <input id="set-model" v-model="form.model" placeholder="nama model" spellcheck="false" />
          </div>
          <div>
            <label for="set-timeout">Timeout (ms)</label>
            <input id="set-timeout" v-model.number="form.timeoutMs" type="number" min="1000" max="300000" step="1000" />
          </div>
        </div>

        <div class="form-row">
          <div>
            <label for="set-key">API key</label>
            <div class="key-field">
              <input id="set-key" v-model="form.key" :type="showKey ? 'text' : 'password'"
                :placeholder="settings?.hasKey ? 'Tersimpan ••••••' : 'Opsional'" autocomplete="off" />
              <button type="button" class="icon-btn" :aria-label="showKey ? 'Sembunyikan key' : 'Tampilkan key'"
                @click="showKey = !showKey">{{ showKey ? '◌' : '◉' }}</button>
            </div>
            <p class="field-hint">Kosongkan untuk mempertahankan key yang tersimpan. Key tidak ditampilkan lagi setelah disimpan.</p>
          </div>
          <div>
            <label for="set-tokens">Maks. token</label>
            <input id="set-tokens" v-model.number="form.maxTokens" type="number" min="128" max="4096" step="128" />
          </div>
        </div>
      </div>
      <p v-else class="off-note">Pemecah LLM dimatikan. Naskah akan dipecah dengan aturan lokal yang deterministik.</p>
    </section>

    <div class="settings-actions">
      <button type="button" class="btn" :disabled="settingsBusy" @click="saveSettings(form)">
        {{ settingsBusy ? 'Menyimpan...' : 'Simpan setelan' }}
      </button>
      <button type="button" class="btn secondary" :disabled="!form.enabled || !form.url || testBusy" @click="testProvider(form)">
        {{ testBusy ? 'Menguji...' : 'Uji koneksi' }}
      </button>
      <span v-if="settings?.updatedAt" class="saved-at">
        Diperbarui {{ new Date(settings.updatedAt).toLocaleString('id-ID') }}
      </span>
    </div>

    <div v-if="testResult" class="test-result" :class="testResult.ok ? 'ok' : 'err'" role="status" aria-live="polite">
      <span class="test-badge" :class="testResult.ok ? 'ok' : 'err'">{{ testResult.ok ? 'Berhasil' : 'Gagal' }}</span>
      <span>{{ testResult.error || `HTTP ${testResult.status} · ${testResult.latencyMs} ms · ${testResult.model || ''}` }}</span>
      <code v-if="testResult.sample">{{ testResult.sample }}</code>
    </div>
    <p v-if="settingsError" class="status err-text">{{ settingsError }}</p>
  </div>
</template>

<style scoped>
.settings-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.settings-head h2 { margin: 0 0 4px; }
.settings-section { border-top: 1px solid var(--line); margin-top: var(--space-4); padding-top: var(--space-4); }
.section-title { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; margin-bottom: var(--space-3); }
.section-title h3 { margin: 0; font-size: var(--font-lg); }
.section-hint { font-size: var(--font-xs); color: var(--muted); }
.preset-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: var(--space-4); }
.preset {
  text-align: left; padding: 10px 12px; border: 1px solid var(--line); border-radius: var(--radius-md);
  background: var(--panel-2); font-weight: 600; font-size: var(--font-sm); display: grid; gap: 2px;
}
.preset small { color: var(--muted); font-weight: 400; font-size: var(--font-xs); }
.preset.active { border-color: var(--accent); background: var(--ring); }
.settings-form { display: grid; gap: 6px; }
.settings-form label { margin-top: var(--space-2); }
.field-hint { font-size: var(--font-xs); color: var(--muted); margin: 0 0 var(--space-2); line-height: 1.5; }
.field-hint code { font-family: var(--font-mono); }
.key-field { display: flex; gap: 6px; align-items: center; }
.key-field input { flex: 1; }
.off-note { color: var(--muted); line-height: 1.6; }
.settings-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.settings-actions .btn { margin-top: var(--space-5); }
.btn.secondary { background: var(--panel-2); color: var(--ink); border: 1px solid var(--line); }
.saved-at { font-size: var(--font-xs); color: var(--muted); margin-top: var(--space-5); }
.test-result {
  margin-top: var(--space-4); padding: 10px 12px; border-radius: var(--radius-md);
  border: 1px solid var(--line); display: grid; gap: 6px; font-size: var(--font-sm);
}
.test-result.ok { border-color: var(--status-ok-ink); }
.test-result.err { border-color: var(--status-err-ink); }
.test-result code { font-family: var(--font-mono); font-size: var(--font-xs); color: var(--muted); word-break: break-all; }
.test-badge { font-weight: 700; }
.test-badge.ok { color: var(--status-ok-ink); }
.test-badge.err { color: var(--status-err-ink); }
@media (max-width: 640px) { .preset-row { grid-template-columns: 1fr; } }
</style>
