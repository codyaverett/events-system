import chalk from 'chalk';
import figlet from 'figlet';
import Table from 'cli-table3';

export const displayBanner = () => {
  console.log(
    chalk.cyan(
      figlet.textSync('Event Dash', {
        font: 'Standard',
        horizontalLayout: 'default',
        verticalLayout: 'default'
      })
    )
  );
  console.log(chalk.gray('System Monitoring CLI v1.0.0\n'));
};

export const displayTable = (data, columns) => {
  if (!data || data.length === 0) {
    console.log(chalk.yellow('No data to display'));
    return;
  }

  const table = new Table({
    head: columns.map(col => chalk.cyan(col.header)),
    style: {
      head: [],
      border: []
    }
  });

  data.forEach(item => {
    const row = columns.map(col => {
      const value = col.accessor(item);
      
      if (col.formatter) {
        return col.formatter(value);
      }
      
      return value || '-';
    });
    
    table.push(row);
  });

  console.log(table.toString());
};

export const displayJson = (data) => {
  console.log(JSON.stringify(data, null, 2));
};

export const displaySuccess = (message) => {
  console.log(chalk.green('✓'), message);
};

export const displayError = (message) => {
  console.error(chalk.red('✗'), message);
};

export const displayWarning = (message) => {
  console.log(chalk.yellow('⚠'), message);
};

export const displayInfo = (message) => {
  console.log(chalk.blue('ℹ'), message);
};

export const formatLevel = (level) => {
  const colors = {
    debug: chalk.gray,
    info: chalk.blue,
    warning: chalk.yellow,
    error: chalk.red,
    critical: chalk.bold.red
  };
  
  return (colors[level] || chalk.white)(level.toUpperCase());
};

export const formatStatus = (status) => {
  const colors = {
    healthy: chalk.green,
    degraded: chalk.yellow,
    down: chalk.red,
    unknown: chalk.gray
  };
  
  return (colors[status] || chalk.white)(status);
};

export const formatDate = (date) => {
  if (!date) return '-';
  return new Date(date).toLocaleString();
};

export const formatDuration = (seconds) => {
  if (!seconds) return '-';
  
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  }
  return `${secs}s`;
};

export default {
  displayBanner,
  displayTable,
  displayJson,
  displaySuccess,
  displayError,
  displayWarning,
  displayInfo,
  formatLevel,
  formatStatus,
  formatDate,
  formatDuration
};