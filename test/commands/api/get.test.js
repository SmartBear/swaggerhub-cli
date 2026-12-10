import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import sinon from 'sinon'
import * as yaml from 'js-yaml'
import config from '../../../src/config/index.js'
import { stubConfig } from '../../helpers/index.js'

const validIdentifier = 'org1/api2/1.0.0'
const jsonResponse = {
  openapi: '3.0.0',
  info: {
    description: 'This is a sample Petstore server.'
  },
  version: '1.0.0',
  title: 'Swagger Petstore'
}

describe('invalid identifier on apis:get', () => {
  it('runs api:get with no identifier provided', async () => {
    const { error } = await runCommand(['api:get'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:get with invalid identifier provided', async () => {
    const { error } = await runCommand(['api:get', 'invalid'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})

describe('valid identifier on api:get', () => {
  beforeEach(() => stubConfig())

  it('runs api:get --json and returns response in json format', async () => {
    nock('https://api.swaggerhub.com/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${validIdentifier}`)
      .reply(200, jsonResponse)

    const { stdout, error } = await runCommand(['api:get', 'org1/api2/1.0.0', '--json'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(JSON.stringify(jsonResponse, null, 2))
  })

  it('runs api:get -j and returns response in json format', async () => {
    nock('https://api.swaggerhub.com/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${validIdentifier}`)
      .reply(200, jsonResponse)

    const { stdout, error } = await runCommand(['api:get', 'org1/api2/1.0.0', '-j'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(JSON.stringify(jsonResponse, null, 2))
  })

  it('runs api:get and returns response in yaml format', async () => {
    nock('https://api.swaggerhub.com/apis', { reqheaders: { Accept: 'application/yaml' } })
      .get(`/${validIdentifier}`)
      .reply(200, yaml.dump(jsonResponse))

    const { stdout, error } = await runCommand(['api:get', 'org1/api2/1.0.0'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(yaml.dump(jsonResponse))
  })

  it('runs api:get to return default API version in yaml format', async () => {
    nock('https://api.swaggerhub.com/apis')
      .get('/org1/api2/settings/default')
      .reply(200, { version: '1.0.0' })
    nock('https://api.swaggerhub.com/apis', { reqheaders: { Accept: 'application/yaml' } })
      .get(`/${validIdentifier}`)
      .reply(200, yaml.dump(jsonResponse))

    const { stdout, error } = await runCommand(['api:get', 'org1/api2'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(yaml.dump(jsonResponse))
  })

  it('runs api:get to return default API version in json format', async () => {
    nock('https://api.swaggerhub.com/apis')
      .get('/org1/api2/settings/default')
      .reply(200, { version: '1.0.0' })
    nock('https://api.swaggerhub.com/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${validIdentifier}`)
      .reply(200, jsonResponse)

    const { stdout, error } = await runCommand(['api:get', 'org1/api2', '-j'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(JSON.stringify(jsonResponse, null, 2))
  })

  it('runs api:get --resolved to return resolved API definition in yaml format', async () => {
    nock('https://api.swaggerhub.com/apis', { reqheaders: { Accept: 'application/yaml' } })
      .get(`/${validIdentifier}?resolved=true`)
      .reply(200, yaml.dump(jsonResponse))

    const { stdout, error } = await runCommand(['api:get', 'org1/api2/1.0.0', '--resolved'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(yaml.dump(jsonResponse))
  })

  it('run api:get -r and returns resolved default API version', async () => {
    nock('https://api.swaggerhub.com/apis')
      .get('/org1/api2/settings/default')
      .reply(200, { version: '1.0.0' })
    nock('https://api.swaggerhub.com/apis', { reqheaders: { Accept: 'application/yaml' } })
      .get(`/${validIdentifier}?resolved=true`)
      .reply(200, yaml.dump(jsonResponse))

    const { stdout, error } = await runCommand(['api:get', 'org1/api2', '-r'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(yaml.dump(jsonResponse))
  })

  it('runs api:get -jr to return resolved definition', async () => {
    nock('https://api.swaggerhub.com/apis', { reqheaders: { Accept: 'application/json' } })
      .get(`/${validIdentifier}?resolved=true`)
      .reply(200, jsonResponse)

    const { stdout, error } = await runCommand(['api:get', 'org1/api2/1.0.0', '-jr'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(JSON.stringify(jsonResponse, null, 2))
  })
})

describe('swaggerhub errors on api:get', () => {
  it('internal server error returned by Swagger, command fails', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/apis')
      .get(`/${validIdentifier}`)
      .reply(500, { message: 'Internal Server Error' })

    const { error } = await runCommand(['api:get', 'org1/api2/1.0.0'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('not found returned by Swagger, command fails', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/apis')
      .get(`/${validIdentifier}`)
      .reply(404, { message: 'Not found' })

    const { error } = await runCommand(['api:get', 'org1/api2/1.0.0'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('not found returned when fetching default version of API', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/apis')
      .get('/org1/api2/settings/default')
      .reply(404, { message: 'Unknown API org1/api2' })

    const { error } = await runCommand(['api:get', 'org1/api2'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('no content returned from swaggerhub', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/apis')
      .get(`/${validIdentifier}`)
      .reply(200)

    const { error } = await runCommand(['api:get', 'org1/api2/1.0.0'])
    expect(error?.message).to.equal('No content field provided')
  })

  it('invalid Swagger URL', async () => {
    sinon.stub(config, 'isURLValid').returns(false)

    const { error } = await runCommand(['api:get', 'org1/api2/1.0.0'])
    expect(error?.message).to.equal('Please verify that the configured Swagger URL is correct.')
  })
})
