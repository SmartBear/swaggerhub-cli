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
    'apis': [
        'testapi'
    ],
    'domains': []
}


describe('invalid project:api:remove command issues', () => {
    it('runs project:api:remove with no identifier provided', async () => {
        const { error } = await runCommand(['project:api:remove'])
        expect(error?.oclif?.exit).to.equal(2)
    })

    it('runs project:api:remove with no project name specified', async () => {
        const { error } = await runCommand(['project:api:remove', 'invalid'])
        expect(error?.oclif?.exit).to.equal(2)
    })

    it('runs project:api:remove with invalid no api specified', async () => {
        const { error } = await runCommand(['project:api:remove', `${validIdentifier}`])
        expect(error?.oclif?.exit).to.equal(2)
    })
})

describe('valid project:api:remove', () => {
        it('runs project:api:remove with a valid project and api', async () => {
            stubConfig(shubUrl)
            nock(`${shubUrl}/projects`)
                .get(`/${validIdentifier}`)
                .reply(200, validProjectJson)
            nock(`${shubUrl}/projects`)
                .put(`/${validIdentifier}`)
                .matchHeader('Content-Type', 'application/json')
                .reply(200)

            const { stdout, error } = await runCommand(['project:api:remove', `${validIdentifier}`, 'testapi'])
            expect(error).to.be.undefined
            expect(stdout).to.contain('Removed API \'testapi\' from project \'testowner/testproject\'')
        })
    })

describe('invalid project:api:remove', () => {
    it('runs project:api:remove with a project that doesn\'t exist', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`)
            .get(`/${validIdentifier}`)
            .reply(404, { message: 'Project \'testproject\' does not exist' })

        const { error } = await runCommand(['project:api:remove', `${validIdentifier}`, 'testapi'])
        expect(error).to.exist
        expect(error.message).to.contain('Project \'testproject\' does not exist')
    })

    it('runs project:api:remove with an organization that doesn\'t exist', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`)
            .get(`/${validIdentifier}`)
            .reply(404, { message: 'Organization \'testowner\' does not exist' })

        const { error } = await runCommand(['project:api:remove', `${validIdentifier}`, 'testapi'])
        expect(error).to.exist
        expect(error.message).to.contain('Organization \'testowner\' does not exist')
    })

    it('runs project:api:remove with an api that isn\'t in the project', async () => {
        stubConfig(shubUrl)
        nock(`${shubUrl}/projects`)
            .get(`/${validIdentifier}`)
            .reply(200, validProjectJson)

        const { stdout, error } = await runCommand(['project:api:remove', `${validIdentifier}`, 'invalid'])
        expect(error).to.be.undefined
        expect(stdout).to.contain('Api \'invalid\' does not exist in project \'testowner/testproject\'')
    })

})
