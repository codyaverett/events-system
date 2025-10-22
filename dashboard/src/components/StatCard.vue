<template>
  <div class="card">
    <div class="card-body">
      <div class="flex items-center justify-between">
        <div class="flex-1">
          <p class="text-sm text-dark-600 dark:text-dark-400">{{ title }}</p>
          <p class="text-2xl font-bold mt-1" :class="valueColor">
            {{ value }}
          </p>
          <p v-if="change !== null" class="text-xs mt-2" :class="changeColor">
            {{ change }} {{ changeLabel }}
          </p>
        </div>
        <div :class="`p-3 rounded-full ${iconBackground}`">
          <component :is="iconComponent" class="h-6 w-6" :class="iconColor" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import {
  ServerIcon,
  ExclamationTriangleIcon,
  ChartBarIcon,
  HeartIcon,
  CircleStackIcon,
  BoltIcon
} from '@heroicons/vue/24/outline';

const props = defineProps({
  title: {
    type: String,
    required: true
  },
  value: {
    type: [String, Number],
    required: true
  },
  change: {
    type: [String, Number],
    default: null
  },
  changeLabel: {
    type: String,
    default: ''
  },
  icon: {
    type: String,
    default: 'ChartBarIcon'
  },
  color: {
    type: String,
    default: 'primary'
  }
});

const iconComponents = {
  ServerIcon,
  ExclamationTriangleIcon,
  ChartBarIcon,
  HeartIcon,
  CircleStackIcon,
  BoltIcon
};

const iconComponent = computed(() => {
  return iconComponents[props.icon] || ChartBarIcon;
});

const colorClasses = {
  primary: {
    value: 'text-primary-600 dark:text-primary-400',
    icon: 'text-primary-600',
    background: 'bg-primary-100 dark:bg-primary-900'
  },
  success: {
    value: 'text-success-600 dark:text-success-400',
    icon: 'text-success-600',
    background: 'bg-success-100 dark:bg-success-900'
  },
  warning: {
    value: 'text-warning-600 dark:text-warning-400',
    icon: 'text-warning-600',
    background: 'bg-warning-100 dark:bg-warning-900'
  },
  danger: {
    value: 'text-danger-600 dark:text-danger-400',
    icon: 'text-danger-600',
    background: 'bg-danger-100 dark:bg-danger-900'
  },
  info: {
    value: 'text-primary-600 dark:text-primary-400',
    icon: 'text-primary-600',
    background: 'bg-primary-100 dark:bg-primary-900'
  }
};

const currentColorClasses = computed(() => {
  return colorClasses[props.color] || colorClasses.primary;
});

const valueColor = computed(() => currentColorClasses.value.value);
const iconColor = computed(() => currentColorClasses.value.icon);
const iconBackground = computed(() => currentColorClasses.value.background);

const changeColor = computed(() => {
  if (props.change === null) return '';
  
  if (props.changeLabel.includes('error') || props.changeLabel.includes('critical') || props.changeLabel.includes('issues')) {
    return props.change > 0 ? 'text-danger-600 dark:text-danger-400' : 'text-dark-500';
  }
  
  return 'text-dark-500';
});
</script>