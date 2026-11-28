<script>
  import { demoMode } from "$lib/api/paths.js";
  import * as m from "$lib/paraglide/messages.js";
</script>


{#if demoMode()}
  <aside class="demo-mode-banner" role="alert" aria-label={m.demo_mode_label()}>
    <svg class="demo-mode-banner-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
    <div class="demo-mode-banner-copy">
      <strong>{m.demo_mode_title()}</strong>
      <span>{m.demo_mode_warning()}</span>
    </div>
    <nav class="demo-mode-banner-links" aria-label={m.demo_mode_website_label()}>
      <a href="https://gomodel.enterpilot.io/?utm_source=gomodel_dashboard" target="_blank" rel="noopener noreferrer">gomodel.enterpilot.io</a>
    </nav>
  </aside>

{/if}

<style>
  .demo-mode-banner {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    margin-bottom: 24px;
    padding: 12px 16px;
    border: 1px solid transparent;
    border-radius: var(--radius-panel);
    background: var(--warning-bg);
    color: var(--text);

    box-shadow: 0 8px 24px color-mix(in srgb, var(--bg) 70%, transparent);
  }

  .demo-mode-banner-icon {
    /* Arco's titled-alert icon (.arco-alert-with-title … svg): 18px. */
    width: 18px;
    height: 18px;
    flex: 0 0 18px;
    color: var(--warning);
  }

  .demo-mode-banner-copy {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
    font-size: 13px;
  }


  .demo-mode-banner :global(strong) {
    flex-shrink: 0;
    color: var(--warning);
    font-size: 12px;
  }


  .demo-mode-banner-links {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
  }

  .demo-mode-banner-links :global(a) {
    display: inline-flex;
    align-items: center;
    min-height: 28px;
    padding: 4px 8px;
    border: 1px solid transparent;
    /* Button-like link inside the warning-1 alert band: Arco puts neutral
       secondary buttons in alerts, so this rides the secondary fill rather
       than another warning wash. Control radius (the banner around it
       keeps the panel radius). */
    border-radius: var(--radius-control);
    background: var(--secondary-btn);

    color: var(--text-secondary);
    font-size: 12px;
    font-weight: 500;
    line-height: 1;
    text-decoration: none;

    white-space: nowrap;
  }

  .demo-mode-banner-links :global(a:hover) {
    background: var(--secondary-btn-hover);
    color: var(--text);
  }


  .demo-mode-banner-links :global(a:focus-visible) {
    outline: 2px solid var(--primary-ring);
    outline-offset: 2px;
  }


  @media (max-width: 768px) {
    .demo-mode-banner {
        align-items: flex-start;
        grid-template-columns: auto minmax(0, 1fr);
      }

    .demo-mode-banner-copy {
        display: grid;
        gap: 2px;
      }

    .demo-mode-banner-links {
        grid-column: 2;
        justify-content: flex-start;
        flex-wrap: wrap;
      }
  }
</style>
