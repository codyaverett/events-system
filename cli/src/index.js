#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import figlet from 'figlet';
import dotenv from 'dotenv';
import eventCommands from './commands/events.js';
import serviceCommands from './commands/services.js';
import alertCommands from './commands/alerts.js';
import metricsCommands from './commands/metrics.js';
import { displayBanner } from './utils/display.js';

dotenv.config();

const program = new Command();

// Display banner
displayBanner();

// Configure the CLI
program
  .name('event-dash')
  .description('CLI tool for Event Dashboard management')
  .version('1.0.0')
  .option('-a, --api-url <url>', 'API URL', process.env.API_URL || 'http://localhost:5000/api')
  .option('-f, --format <format>', 'Output format (json|table)', 'table');

// Add event commands
const events = program
  .command('events')
  .description('Manage events');

events
  .command('list')
  .description('List events')
  .option('-s, --service <service>', 'Filter by service')
  .option('-l, --level <level>', 'Filter by level (debug|info|warning|error|critical)')
  .option('-t, --tag <tag>', 'Filter by tag')
  .option('--limit <limit>', 'Limit number of results', '20')
  .action(eventCommands.listEvents);

events
  .command('create')
  .description('Create a new event')
  .action(eventCommands.createEvent);

events
  .command('get <id>')
  .description('Get event by ID')
  .action(eventCommands.getEvent);

events
  .command('delete <id>')
  .description('Delete event by ID')
  .action(eventCommands.deleteEvent);

events
  .command('tag <id>')
  .description('Update event tags')
  .action(eventCommands.tagEvent);

events
  .command('watch')
  .description('Watch events in real-time')
  .option('-s, --service <service>', 'Filter by service')
  .option('-l, --level <level>', 'Filter by level')
  .action(eventCommands.watchEvents);

// Add service commands
const services = program
  .command('services')
  .description('Manage services');

services
  .command('list')
  .description('List all services')
  .action(serviceCommands.listServices);

services
  .command('get <identifier>')
  .description('Get service by ID or name')
  .action(serviceCommands.getService);

services
  .command('create')
  .description('Create a new service')
  .action(serviceCommands.createService);

services
  .command('update <id>')
  .description('Update service')
  .action(serviceCommands.updateService);

services
  .command('status <id> <status>')
  .description('Update service status (healthy|degraded|down|unknown)')
  .action(serviceCommands.updateStatus);

services
  .command('delete <id>')
  .description('Delete service')
  .action(serviceCommands.deleteService);

services
  .command('health')
  .description('Show service health overview')
  .action(serviceCommands.healthOverview);

// Add alert commands
const alerts = program
  .command('alerts')
  .description('Manage alerts');

alerts
  .command('list')
  .description('List alerts')
  .option('-a, --active', 'Show only active alerts')
  .option('-s, --service <service>', 'Filter by service ID')
  .option('--severity <severity>', 'Filter by severity')
  .action(alertCommands.listAlerts);

alerts
  .command('get <id>')
  .description('Get alert by ID')
  .action(alertCommands.getAlert);

alerts
  .command('create')
  .description('Create a new alert')
  .action(alertCommands.createAlert);

alerts
  .command('resolve <id>')
  .description('Resolve an alert')
  .action(alertCommands.resolveAlert);

alerts
  .command('delete <id>')
  .description('Delete alert')
  .action(alertCommands.deleteAlert);

alerts
  .command('stats')
  .description('Show alert statistics')
  .action(alertCommands.alertStats);

// Add metrics commands
const metrics = program
  .command('metrics')
  .description('Manage metrics');

metrics
  .command('list <serviceId>')
  .description('List metrics for a service')
  .option('--from <date>', 'From date')
  .option('--to <date>', 'To date')
  .option('--limit <limit>', 'Limit results', '50')
  .action(metricsCommands.listMetrics);

metrics
  .command('record <serviceId>')
  .description('Record metrics for a service')
  .action(metricsCommands.recordMetrics);

metrics
  .command('latest')
  .description('Show latest metrics for all services')
  .action(metricsCommands.latestMetrics);

metrics
  .command('aggregate')
  .description('Show aggregated metrics')
  .option('-i, --interval <interval>', 'Interval (1h|24h|7d|30d)', '24h')
  .option('-g, --group-by <groupBy>', 'Group by (service|time)', 'service')
  .action(metricsCommands.aggregateMetrics);

// Interactive mode
program
  .command('interactive')
  .description('Start interactive mode')
  .action(async () => {
    const { default: interactive } = await import('./interactive.js');
    await interactive();
  });

// Parse arguments
program.parse(process.argv);

// Show help if no command provided
if (!process.argv.slice(2).length) {
  program.outputHelp();
}