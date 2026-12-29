<template>
  <footer class="footer">
    <div class="container footer__inner">
      <!-- Brand -->
      <div class="footer__brand">
        <div class="footer__logo">
          <span class="footer__logo-text">{{ t('footer.brand') }}</span>
          <span class="footer__logo-sub">{{ t('footer.university') }}</span>
        </div>
        <p class="footer__tagline">
          {{ t('footer.tagline') }}
        </p>
      </div>

      <!-- Quick Links -->
      <div class="footer__links">
        <h2 class="footer__heading">{{ t('footer.quickLinks') }}</h2>
        <nav class="footer__nav">
          <NuxtLink
            v-for="item in quickLinks"
            :key="item.to"
            :to="item.to"
            class="footer__link"
          >{{ t(item.labelKey) }}</NuxtLink>
        </nav>
      </div>

      <!-- Contact -->
      <div class="footer__contact">
        <h2 class="footer__heading">{{ t('footer.contact') }}</h2>
        <address class="footer__address">
          <p>
            <strong>{{ t('footer.director') }}</strong><br>
            {{ t('footer.directorTitle') }}<br>
            {{ t('footer.department') }}
          </p>
          <p v-if="contactEmail">
            <a :href="`mailto:${contactEmail}`" class="footer__email">
              {{ contactEmail }}
            </a>
          </p>
        </address>
      </div>
    </div>

    <!-- Bottom Bar -->
    <div class="footer__bottom">
      <div class="container footer__bottom-inner">
        <p class="footer__copyright">
          &copy; {{ currentYear }} {{ t('footer.copyright') }}
        </p>
        <div class="footer__external" v-if="externalUrl">
          <a :href="externalUrl" target="_blank" rel="noopener" class="footer__external-link">
            {{ t(appConfig.markuxt?.contact?.externalLabelKey || 'footer.universityLink') }}
            <LinkOut class="icon-inline" theme="outline" :size="12" fill="currentColor" :stroke-width="2" />
          </a>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import LinkOut from '@icon-park/vue-next/es/icons/LinkOut'

const { t } = useI18n()
const appConfig = useAppConfig()
// `useState` seeds the year at prerender and ships it in the payload — a plain
// `new Date()` in setup would read the prerender year on the server and the
// current one on the client, i.e. a guaranteed text mismatch every January.
const currentYear = useState('markuxt-footer-year', () => new Date().getFullYear())
onMounted(() => {
  currentYear.value = new Date().getFullYear()
})

const contactEmail = computed(() => appConfig.markuxt?.contact?.email || '')
const externalUrl = computed(() => appConfig.markuxt?.contact?.externalUrl || '')

// Quick links from navigation config (exclude home)
const quickLinks = computed(() =>
  (appConfig.markuxt?.navigation || []).filter(item => item.to !== '/')
)
</script>

<style scoped>
.footer {
  background: var(--surface-brand);
  color: var(--color-on-brand);
  padding-top: var(--spacing-3xl);
  padding-bottom: var(--spacing-lg);
}

.footer__inner {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  gap: var(--spacing-2xl);
}

/* Brand */
.footer__brand {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.footer__logo {
  display: flex;
  flex-direction: column;
}

.footer__logo-text {
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.2;
}

.footer__logo-sub {
  font-size: 0.875rem;
  opacity: 0.8;
  font-weight: 400;
}

.footer__tagline {
  font-size: 0.9375rem;
  line-height: 1.6;
  opacity: 0.7;
  max-width: 300px;
  margin: 0;
}

/* Links */
.footer__heading {
  font-family: var(--font-body);
  font-size: 0.875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-accent);
  margin-bottom: var(--spacing-md);
}

.footer__nav {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.footer__link {
  font-size: 0.9375rem;
  color: var(--footer-link);
  text-decoration: none;
  transition: color 0.2s ease;
}

.footer__link:hover {
  color: var(--color-accent);
}

/* Contact */
.footer__address {
  font-style: normal;
  font-size: 0.9375rem;
  line-height: 1.6;
  opacity: 0.8;
}

.footer__address p {
  margin-bottom: var(--spacing-sm);
}

.footer__email {
  color: var(--color-accent);
  text-decoration: none;
}

.footer__email:hover {
  text-decoration: underline;
}

/* Bottom Bar */
.footer__bottom {
  margin-top: var(--spacing-2xl);
  padding-top: var(--spacing-lg);
  border-top: 1px solid var(--footer-border);
}

.footer__bottom-inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.footer__copyright {
  font-size: 0.875rem;
  opacity: 0.6;
  margin: 0;
}

.footer__external-link {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-size: 0.875rem;
  color: var(--footer-link-muted);
  text-decoration: none;
  transition: color 0.2s ease;
}

.footer__external-link:hover {
  color: var(--color-accent);
}

/* Responsive */
@media (max-width: 768px) {
  .footer {
    padding-top: var(--spacing-2xl);
  }

  .footer__inner {
    grid-template-columns: 1fr;
    gap: var(--spacing-xl);
  }

  .footer__bottom-inner {
    flex-direction: column;
    gap: var(--spacing-md);
    text-align: center;
  }
}
</style>
