<script>
  // Global toast stack for the flash store. Mounted once in App.svelte;
  // pages call flash.success()/flash.error() instead of rendering their
  // own notice/error banners.
  import { fly, fade } from "svelte/transition";
  import { backOut } from "svelte/easing";
  import { CircleCheck, TriangleAlert } from "lucide";
  import Icon from "$lib/components/atoms/Icon.svelte";
  import { flash } from "$lib/stores/flash.svelte.js";
  import * as m from "$lib/paraglide/messages.js";
</script>


<div class="flash-region">
  {#each flash.toasts as toast (toast.id)}
    <div
      class="flash-toast"
      class:flash-toast-success={toast.kind === "success"}
      class:flash-toast-error={toast.kind === "error"}
      role={toast.kind === "error" ? "alert" : "status"}
      aria-live={toast.kind === "error" ? "assertive" : "polite"}
      in:fly={{ y: -24, duration: 360, easing: backOut }}
      out:fade={{ duration: 150 }}
    >
      <Icon
        icon={toast.kind === "success" ? CircleCheck : TriangleAlert}
        class="flash-toast-icon"
      />
      <span class="flash-toast-text">{toast.text}</span>
      <button
        type="button"
        class="flash-toast-dismiss"
        aria-label={m.notification_dismiss()}
        onclick={() => flash.dismiss(toast.id)}
      >
        &times;
      </button>
    </div>
  {/each}

</div>

<style>
  /* Anchored top-center over the main content area: spans from the
     sidebar's right edge to the viewport edge, toasts centered within. */
  .flash-region {
    position: fixed;
    top: 16px;
    left: var(--sidebar-width);
    right: 0;
    /* Above modal shells (z 90) so feedback fired from a dialog is seen. */
    z-index: 120;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;

    pointer-events: none;
  }

  /* Track the sidebar's collapsed (60px) width; same on mobile. */

  :global(.sidebar.sidebar-collapsed) ~ .flash-region {
    left: 60px;
  }

  @media (max-width: 768px) {
    .flash-region {
      left: 60px;
    }
  }

  .flash-toast {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 12px 12px 12px 16px;
    border-radius: var(--radius-panel);
    font-size: 14px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
    pointer-events: auto;
    width: max-content;

    max-width: min(480px, calc(100% - 32px));
    /* Entry attention pulse: a colored glow (the kind's hue, set as
       --toast-hue below) that fades out, layered on the fly-in slide. */
    animation: flash-toast-glow 900ms ease-out;
  }

  @keyframes flash-toast-glow {
    0% {
      box-shadow:
        0 0 0 4px color-mix(in srgb, var(--toast-hue, var(--text)) 45%, transparent),
        0 10px 30px rgba(0, 0, 0, 0.35);
    }
    100% {
      box-shadow:
        0 0 0 4px transparent,
        0 10px 30px rgba(0, 0, 0, 0.35);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .flash-toast {
      animation: none;
    }
  }

  /* Arco Message language (measured from .arco-message-success/.arco-
     message-error): a NEUTRAL popup surface with a neutral border and body
     text — the icon alone carries the status hue. The tinted-background
     treatment belongs to Arco's inline Alert, not its floating messages. */
  .flash-toast-success {
    --toast-hue: var(--success);

    background: var(--bg-popup);
    border: 1px solid var(--border);
    color: var(--text);
  }

  .flash-toast-error {
    --toast-hue: var(--danger);

    background: var(--bg-popup);
    border: 1px solid var(--border);
    color: var(--text);
  }

  .flash-toast-success :global(.flash-toast-icon) {
    color: var(--success);
  }

  .flash-toast-error :global(.flash-toast-icon) {
    color: var(--danger);
  }


  .flash-toast-text {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  :global(.flash-toast-icon) {
    flex-shrink: 0;
    /* Arco's floating Message icon (.arco-message-icon): 20px. */
    width: 20px;
    height: 20px;
  }


  .flash-toast-dismiss {
    flex-shrink: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font-size: 18px;
    line-height: 1;
    padding: 0 2px;
    cursor: pointer;
    opacity: 0.7;
  }

  .flash-toast-dismiss:hover {
    opacity: 1;
  }
</style>
