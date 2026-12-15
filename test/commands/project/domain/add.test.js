import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../../helpers/index.js'
const validIdentifier = 'testowner/testproject'
const shubUrl = 'https://test-api.swaggerhub.com'

describe('invalid project:domain:add command issues', () => {
    it('runs project:domain:add with no identifier provided', async () => {
        const { error } = await runCommand(['project:domain:add'])
        expect(error?.oclif?.exit).to.equal(2)
    })

    it('runs project:domain:add with no project name specified', async () => {
        const { error } = await runCommand(['project:domain:add', 'invalid'])
        expect(error?.oclif?.exit).to.equal(2)
    })

    it('runs project:domain:add with no domain name', async () => {
        const { error } = await runCommand(['project:domain:add', `${validIdentifier}`])
        expect(error?.oclif?.exit).to.equal(2)
    })
})

describe('valid project:domain:add',
    () => {
        it('runs project:domain:add', async () => {
            stubConfig(shubUrl)
            nock(`${shubUrl}/projects`)
                .put(`/${validIdentifier}/domains/testdomain`)
                .matchHeader('Content-Type', 'application/json')
                .reply(200)

            const { stdout, error } = await runCommand(['project:domain:add', `${validIdentifier}`, 'testdomain'])
            expect(error).to.be.undefined
            expect(stdout).to.contain('Added domain \'testdomain\' to project \'testowner/testproject\'')
        })
    })

describe('invalid project:domain:add', () => {
    it('runs project:domain:add with a project that doesn\'t exist', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`)
            .put(`/${validIdentifier}/domains/testdomain`)
            .matchHeader('Content-Type', 'application/json')
            .reply(404, { message: 'Project \'testproject\' does not exist' })

        const { error } = await runCommand(['project:domain:add', `${validIdentifier}`,'testdomain'])
        expect(error).to.exist
        expect(error.message).to.contain('Project \'testproject\' does not exist')
    })

    it('runs project:domain:add with an owner that doesn\'t exist', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`)
            .put(`/${validIdentifier}/domains/testdomain`)
            .reply(404, { message: 'Unknown owner \'testowner\'' })

        const { error } = await runCommand(['project:domain:add', `${validIdentifier}`, 'testdomain'])
        expect(error).to.exist
        expect(error.message).to.equal('Unknown owner \'testowner\'')
    })

    it('runs project:domain:add with a domain that already exists in the project', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`)
            .put(`/${validIdentifier}/domains/testdomain`)
            .reply(409, {
                    'error': 'The spec already exists in the project'
                }
            )

        const { error } = await runCommand(['project:domain:add', `${validIdentifier}`, 'testdomain'])
        expect(error).to.exist
        expect(error.message).to.contain('The spec already exists in the project')
    })
})
