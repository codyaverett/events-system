<template>
  <div 
    v-if="count > 0"
    class="inline-flex items-center"
  >
    <span class="text-xs text-dark-600 dark:text-dark-400 mr-1">
      {{ label }}:
    </span>
    <span 
      class="inline-flex items-center justify-center px-2 py-1 text-xs font-bold rounded-full"
      :class="badgeClasses"
    >
      {{ formattedCount }}
    </span>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  count: {
    type: Number,
    default: 0
  },
  type: {
    type: String,
    default: 'default',
    validator: (value) => ['default', 'primary', 'success', 'warning', 'danger'].includes(value)
  },
  label: {
    type: String,
    default: ''
  },
  max: {
    type: Number,
    default: 99
  }
});

const formattedCount = computed(() => {
  if (props.count > props.max) {
    return `${props.max}+`;
  }
  return props.count.toString();
});

const badgeClasses = computed(() => {
  const classes = {
    default: 'bg-dark-200 text-dark-700 dark:bg-dark-700 dark:text-dark-200',
    primary: 'bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-200',
    success: 'bg-success-100 text-success-700 dark:bg-success-900 dark:text-success-200',
    warning: 'bg-warning-100 text-warning-700 dark:bg-warning-900 dark:text-warning-200',
    danger: 'bg-danger-100 text-danger-700 dark:bg-danger-900 dark:text-danger-200'
  };
  
  return classes[props.type] || classes.default;
});
</script>