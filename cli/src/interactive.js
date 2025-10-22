import inquirer from 'inquirer';
import { displayInfo } from './utils/display.js';

const interactive = async () => {
  displayInfo('Interactive mode coming soon!');
  
  const answers = await inquirer.prompt([
    {
      type: 'list',
      name: 'action',
      message: 'What would you like to do?',
      choices: [
        'View Events',
        'Manage Services',
        'Check Alerts',
        'Exit'
      ]
    }
  ]);

  if (answers.action === 'Exit') {
    process.exit(0);
  }

  displayInfo(`You selected: ${answers.action}`);
};

export default interactive;