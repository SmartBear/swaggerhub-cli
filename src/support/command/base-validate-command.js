import { Flags } from '@oclif/core'
import BaseCommand from '../../support/command/base-command.js'
import { renderTable } from './print-table.js'

class BaseValidateCommand extends BaseCommand {

    exitWithCode(flags, validationResult) {
        const hasCritical = validationResult.validation.some(err => err.severity.toUpperCase() === 'CRITICAL')
        const exitCode = hasCritical && flags['fail-on-critical'] ? 1 : 0
        this.exit(exitCode)
    }

    printValidationOutput(flags, validationResult) {
        if (validationResult.validation.length && !flags['json']) {
            this.log(renderTable(validationResult.validation, ['line', 'severity', 'description']))
        } else {
            this.log(JSON.stringify(validationResult, null, 2))
        }
    }
}

BaseValidateCommand.flags = {
    'fail-on-critical': Flags.boolean({
        char: 'c',
        description: 'Exit with error code 1 if there are critical standardization errors present',
        default: false
    }),
    'json': Flags.boolean({
        char: 'j',
        description: 'Print output in JSON instead of table format',
        default: false
    }),
    ...BaseCommand.flags
}
export default BaseValidateCommand