import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../helpers/index.js'
const validIdentifier = 'testowner/testproject'
const shubUrl = 'https://test-api.swaggerhub.com'

describe('valid project:delete', () => {
    it('runs project:delete and returns success response', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`)
            .delete(`/${validIdentifier}`)
            .reply(200, `Deleted project \'${validIdentifier}\'`)

        const { stdout, error } = await runCommand(['project:delete', 'testowner/testproject'])
        expect(error).to.be.undefined
        expect(stdout).to.contain(`Deleted project \'${validIdentifier}\'`)
    })
})

describe('invalid project:delete command problems', () => {
    it('runs project:delete with no identifier provided', async () => {
        const { error } = await runCommand(['project:delete'])
        expect(error?.oclif?.exit).to.equal(2)
    })

    it('runs project:delete with invalid identifier provided', async () => {
        const { error } = await runCommand(['project:delete', 'invalid'])
        expect(error?.oclif?.exit).to.equal(2)
    })
})

describe('invalid project:delete', () => {
    it('runs project:delete with a project that doesn\'t exist', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`)
            .delete(`/${validIdentifier}`)
            .reply(404, { message: 'The specified project was not found' })

        const { error } = await runCommand(['project:delete', `${validIdentifier}`])
        expect(error).to.exist
        expect(error.message).to.equal('The specified project was not found')
    })
})