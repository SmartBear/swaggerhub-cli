import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../helpers/index.js'
const validIdentifier = 'org/api/1.0.0'
const shubUrl = 'https://test-api.swaggerhub.com'

describe('valid integration:create', () => {
  it('runs integration:create with json config file', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .post(`/${validIdentifier}/integrations`)
      .matchHeader('Content-Type', 'application/json')
      .reply(201)

    const { stdout, error } = await runCommand(['integration:create', `${validIdentifier}`, '--file=test/resources/github.json'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Created integration on API \'org/api/1.0.0\'')
  })

  it('runs integration:create on default API version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/settings/default')
      .reply(200, { version: '1.0.0' })
    nock(`${shubUrl}/apis`)
      .post(`/${validIdentifier}/integrations`)
      .matchHeader('Content-Type', 'application/json')
      .reply(201)

    const { stdout, error } = await runCommand(['integration:create', 'org/api', '--file=test/resources/github.json'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Created integration on API \'org/api/1.0.0\'')
  })
})

describe('invalid integration:create command issues', () => {
  it('runs integration:create with no identifier provided', async () => {
    const { error } = await runCommand(['integration:create'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs integration:create with no required --file flag', async () => {
    const { error } = await runCommand(['integration:create', 'invalid'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs integration:create with org identifier provided', async () => {
    const { error } = await runCommand(['integration:create', 'owner', '-f=test/resources/github.json'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})

describe('invalid integration:create', () => {
  it('runs integration:create with integration name conflict', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .post(`/${validIdentifier}/integrations`)
      .reply(409, { message: 'Integration \'Integration Name\' already exists' })

    const { error } = await runCommand(['integration:create', `${validIdentifier}`, '--file=test/resources/github.json'])
    expect(error).to.exist
    expect(error.message).to.contain('Integration \'Integration Name\' already exists')
  })

  it('runs integration:create with an API that doesn\'t exist', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .post(`/${validIdentifier}/integrations`)
      .reply(404, { message: 'Unknown API org/api/1.0.0' })

    const { error } = await runCommand(['integration:create', `${validIdentifier}`, '--file=test/resources/github.json'])
    expect(error).to.exist
    expect(error.message).to.equal('Unknown API org/api/1.0.0')
  })
})
