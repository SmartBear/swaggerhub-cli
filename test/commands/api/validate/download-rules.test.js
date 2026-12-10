/* eslint-disable max-len */
import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import sinon from 'sinon'
import config from '../../../../src/config/index.js'
import { stubConfig } from '../../../helpers/index.js'
import { ruleset, rulesetWithDisabledRule, rulesetWithSystemRule, rulesetWithDisabledAndSystemRule } from '../../../resources/rulesets.js'

const orgName = 'org1'

describe('invalid api:validate:download-rules', () => {
    it('runs api:validate:download-rules with no organization name provided', async () => {
        const { error } = await runCommand(['api:validate:download-rules'])
        expect(error?.oclif?.exit).to.equal(2)
    })

    it('Access Denied returned when trying to fetch ruleset of not existing or not available organization', async () => {
        stubConfig()
        nock('https://api.swaggerhub.com/standardization', { reqheaders: { Accept: 'application/json' } })
            .get('/org2/spectral')
            .query({ includeSystemRules: false, includeDisabledRules: false })
            .reply(404, 'Access Denied')

        const { error } = await runCommand(['api:validate:download-rules', 'org2'])
        expect(error?.oclif?.exit).to.equal(2)
    })

    it('invalid Swagger URL provided in the config', async () => {
        sinon.stub(config, 'isURLValid').returns(false)

        const { error } = await runCommand(['api:validate:download-rules', 'org1'])
        expect(error?.message).to.equal('Please verify that the configured Swagger URL is correct.')
    })
})

describe('valid api:validate:download-rules', () => {
    beforeEach(() => stubConfig())

    it('runs api:validate:download-rules and returns organization rules without system rules nor disabled rules', async () => {
        nock('https://api.swaggerhub.com/standardization', { reqheaders: { Accept: 'application/json' } })
            .get(`/${orgName}/spectral`)
            .query({ includeSystemRules: false, includeDisabledRules: false })
            .reply(200, ruleset)

        const { stdout, error } = await runCommand(['api:validate:download-rules', 'org1'])
        expect(error).to.be.undefined
        expect(stdout).to.contain(JSON.stringify(ruleset, null, 2))
    })

    it('runs api:validate:download-rules and returns organization rules with system rules, but without disabled rules', async () => {
        nock('https://api.swaggerhub.com/standardization', { reqheaders: { Accept: 'application/json' } })
            .get(`/${orgName}/spectral`)
            .query({ includeSystemRules: true, includeDisabledRules: false })
            .reply(200, rulesetWithSystemRule)

        const { stdout, error } = await runCommand(['api:validate:download-rules', 'org1', '-s'])
        expect(error).to.be.undefined
        expect(stdout).to.contain(JSON.stringify(rulesetWithSystemRule, null, 2))
    })

    it('runs api:validate:download-rules and returns organization rules without system rules, but with disabled rules', async () => {
        nock('https://api.swaggerhub.com/standardization', { reqheaders: { Accept: 'application/json' } })
            .get(`/${orgName}/spectral`)
            .query({ includeSystemRules: false, includeDisabledRules: true })
            .reply(200, rulesetWithDisabledRule)

        const { stdout, error } = await runCommand(['api:validate:download-rules', 'org1', '-d'])
        expect(error).to.be.undefined
        expect(stdout).to.contain(JSON.stringify(rulesetWithDisabledRule, null, 2))
    })

    it('runs api:validate:download-rules and returns organization rules with system rules and disabled rules', async () => {
        nock('https://api.swaggerhub.com/standardization', { reqheaders: { Accept: 'application/json' } })
            .get(`/${orgName}/spectral`)
            .query({ includeSystemRules: true, includeDisabledRules: true })
            .reply(200, rulesetWithDisabledAndSystemRule)

        const { stdout, error } = await runCommand(['api:validate:download-rules', 'org1', '-s', '-d'])
        expect(error).to.be.undefined
        expect(stdout).to.contain(JSON.stringify(rulesetWithDisabledAndSystemRule, null, 2))
    })
})
