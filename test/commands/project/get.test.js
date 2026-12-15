import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import sinon from 'sinon'
import { stubConfig } from '../../helpers/index.js'
import config from '../../../src/config/index.js'
const validIdentifier = 'testowner/testproject'
const jsonResponse = {
    'owner': 'testowner',
    'name': 'testproject',
    'description': '',
    'apis': [
        'testapi'
    ],
    'domains': []
}

describe('invalid identifier on project:get', () => {
    it('runs project:get with no identifier provided', async () => {
        const { error } = await runCommand(['project:get'])
        expect(error?.oclif?.exit).to.equal(2)
    })

    it('runs project:get with invalid identifier provided', async () => {
        const { error } = await runCommand(['project:get', 'invalid'])
        expect(error?.oclif?.exit).to.equal(2)
    })
})

describe('valid identifier on project:get', () => {
    it('runs project:get  returns response in json format', async () => {
        stubConfig('https://test.api.swaggerhub.com')
        nock('https://test.api.swaggerhub.com/projects', { reqheaders: { Accept: 'application/json' } })
            .get(`/${validIdentifier}`)
            .reply(200, jsonResponse)

        const { stdout, error } = await runCommand(['project:get', 'testowner/testproject'])
        expect(error).to.be.undefined
        expect(stdout).to.contain(JSON.stringify(jsonResponse, null, 2))
    })
})

describe('swaggerhub errors on project:get', () => {
    it('internal server error returned by Swagger, command fails', async () => {
        stubConfig('https://test.api.swaggerhub.com')
        nock('https://test.api.swaggerhub.com/projects')
            .get(`/${validIdentifier}`)
            .reply(500, { message: 'Internal Server Error' })

        const { error } = await runCommand(['project:get', 'testowner/testproject'])
        expect(error?.oclif?.exit).to.equal(2)
    })

    it('not found returned by Swagger, command fails', async () => {
        stubConfig('https://test.api.swaggerhub.com')
        nock('https://test.api.swaggerhub.com/projects')
            .get(`/${validIdentifier}`)
            .reply(404, { message: 'Not found' })

        const { error } = await runCommand(['project:get', 'testowner/testproject'])
        expect(error?.oclif?.exit).to.equal(2)
    })

    it('not found returned when fetching non-existant project', async () => {
        stubConfig('https://test.api.swaggerhub.com')
        nock('https://test.api.swaggerhub.com/projects')
            .get('/testowner/nonexistantproject')
            .reply(404, { message: 'Unknown project testowner/nonexistantproject' })

        const { error } = await runCommand(['project:get', 'testowner/nonexistantproject'])
        expect(error?.oclif?.exit).to.equal(2)
    })

    it('no content returned from swaggerhub', async () => {
        stubConfig('https://test.api.swaggerhub.com')
        nock('https://test.api.swaggerhub.com/projects')
            .get(`/${validIdentifier}`)
            .reply(200)

        const { error } = await runCommand(['project:get', 'testowner/testproject'])
        expect(error).to.exist
        expect(error.message).to.equal('No content field provided')
    })

    it('invalid Swagger URL', async () => {
        sinon.stub(config, 'isURLValid').returns(false)

        const { error } = await runCommand(['project:get', 'testowner/testproject'])
        expect(error).to.exist
        expect(error.message).to.equal('Please verify that the configured Swagger URL is correct.')
    })
})