<script>
  // Standard 32px dialog/drawer close button (.dialog-close-btn styles).
  // `iconClass` keeps the 14px control-icon ladder (DESIGN.md §5) as the
  // default; callers no longer override it with "".
  import Icon from "./Icon.svelte";
  import { X } from "lucide";

  let {
    label = "Close",
    onclick,
    class: className = "",
    iconClass = "table-icon-svg",
    disabled = false,
    el = $bindable(null),
  } = $props();
</script>


<button
  type="button"
  class={["dialog-close-btn", className]}
  aria-label={label}
  {disabled}
  {onclick}
  bind:this={el}
>
  <Icon icon={X} class={iconClass} />

</button>

<style>
  .dialog-close-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 32px;
    width: 32px;
    min-width: 32px;
    height: 32px;
    padding: 0;
    background: var(--secondary-btn);
    border: 1px solid transparent;
    border-radius: var(--radius-control);
    color: var(--text-muted);
    cursor: pointer;
    font: inherit;
    line-height: 1;

    transition: background 0.15s, border-color 0.15s, color 0.15s;
  }

  .dialog-close-btn:hover {
    color: var(--text);
    background: var(--bg-surface-hover);
  }

  .dialog-close-btn:focus-visible {
    outline: 2px solid var(--primary-ring);
    outline-offset: 2px;
  }
</style>
