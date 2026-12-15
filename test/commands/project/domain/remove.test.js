import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../../helpers/index.js'
const validIdentifier = 'testowner/testproject'
const shubUrl = 'https://test-api.swaggerhub.com'
const validProjectJson = {
    'owner': 'testowner',
    'name': 'testproject',
    'description': '',
    'apis': [],
    'domains': [
        'testdomain'
    ]
}


describe('invalid project:domain:remove command issues', () => {
    it('runs project:domain:remove with no identifier provided', async () => {
        const { error } = await runCommand(['project:domain:remove'])
        expect(error?.oclif?.exit).to.equal(2)
    })

    it('runs project:domain:remove with no project name specified', async () => {
        const { error } = await runCommand(['project:domain:remove', 'invalid'])
        expect(error?.oclif?.exit).to.equal(2)
    })

    it('runs project:domain:remove with invalid no domain specified', async () => {
        const { error } = await runCommand(['project:domain:remove', `${validIdentifier}`])
        expect(error?.oclif?.exit).to.equal(2)
    })
})

describe('valid project:domain:remove', () => {
        it('runs project:domain:remove with a valid project and domain', async () => {
            stubConfig(shubUrl)
            nock(`${shubUrl}/projects`)
                .get(`/${validIdentifier}`)
                .reply(200, validProjectJson)
            nock(`${shubUrl}/projects`)
                .put(`/${validIdentifier}`)
                .matchHeader('Content-Type', 'application/json')
                .reply(200)

            const { stdout, error } = await runCommand(['project:domain:remove', `${validIdentifier}`, 'testdomain'])
            expect(error).to.be.undefined
            expect(stdout).to.contain('Removed domain \'testdomain\' from project \'testowner/testproject\'')
        })
    })

describe('invalid project:domain:remove', () => {
    it('runs project:domain:remove with a project that doesn\'t exist', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`)
            .get(`/${validIdentifier}`)
            .reply(404, { message: 'Project \'testproject\' does not exist' })

        const { error } = await runCommand(['project:domain:remove', `${validIdentifier}`, 'testdomain'])
        expect(error).to.exist
        expect(error.message).to.contain('Project \'testproject\' does not exist')
    })

    it('runs project:domain:remove with an organization that doesn\'t exist', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`)
            .get(`/${validIdentifier}`)
            .reply(404, { message: 'Organization \'testowner\' does not exist' })

        const { error } = await runCommand(['project:domain:remove', `${validIdentifier}`, 'testdomain'])
        expect(error).to.exist
        expect(error.message).to.contain('Organization \'testowner\' does not exist')
    })

    it('runs project:domain:remove with a domain that isn\'t in the project', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`)
            .get(`/${validIdentifier}`)
            .reply(200, validProjectJson)

        const { stdout, error } = await runCommand(['project:domain:remove', `${validIdentifier}`, 'invalid'])
        expect(error).to.be.undefined
        expect(stdout).to.contain('Domain \'invalid\' does not exist in project \'testowner/testproject\'')
    })

})
