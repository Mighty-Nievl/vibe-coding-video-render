<script setup lang="ts">
const { login } = useDashboard()
const value = ref('')
const error = ref('')
const loading = ref(false)
const revealed = ref(false)

async function submit() {
  if (loading.value) return
  error.value = ''
  loading.value = true
  try { await login(value.value) }
  catch (e: any) { error.value = e.message }
  finally { loading.value = false }
}
</script>

<template>
  <div class="wrap login-wrap">
    <div class="card login-card">
      <h1>Video Generator</h1>
      <p class="sub">Masukkan kunci dashboard untuk melanjutkan.</p>
      <form @submit.prevent="submit">
        <label for="key">Dashboard key</label>
        <div class="key-field">
          <input
            id="key" name="dashboard-key" v-model="value"
            :type="revealed ? 'text' : 'password'"
            autocomplete="current-password" placeholder="••••••••" required
          />
          <button
            class="icon-btn" type="button"
            :title="revealed ? 'Sembunyikan kunci' : 'Tampilkan kunci'"
            :aria-label="revealed ? 'Sembunyikan kunci' : 'Tampilkan kunci'"
            @click="revealed = !revealed"
          >{{ revealed ? '◌' : '◉' }}</button>
        </div>
        <button type="submit" class="btn" :disabled="loading || !value.trim()">
          <span v-if="loading" class="spinner"></span>
          {{ loading ? 'Memasuki...' : 'Masuk' }}
        </button>
      </form>
      <p v-if="error" class="status err-text">{{ error }}</p>
    </div>
  </div>
</template>
