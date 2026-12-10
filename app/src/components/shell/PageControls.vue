<script setup lang="ts">
// Puts a page's own controls (week navigation, view switch) in the top bar, beside the title.
</script>

<template>
  <Teleport defer to="#topbar-controls"><slot /></Teleport>
</template>
