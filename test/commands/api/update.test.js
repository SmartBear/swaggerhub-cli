import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../helpers/index.js'
const validIdentifier = 'org/api/1.0.0'
const shubUrl = 'https://test-api.swaggerhub.com'

describe('invalid api:update command issues', () => {
  it('runs api:update with no identifier provided', async () => {
    const { error } = await runCommand(['api:update'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:update with no required --file flag', async () => {
    const { error } = await runCommand(['api:update', 'invalid'])
    expect(error.message).to.contain('No updates specified')
  })

  it('runs api:update with no required --visibility flag', async () => {
    const { error } = await runCommand(['api:update', 'org/api', '-f=test/resources/valid_api.json', '--visibility'])
    expect(error.message).to.equal('Flag --visibility expects one of these values: public, private')
  })

  it('runs api:update with unexpected value for required --visibility flag', async () => {
    const { error } = await runCommand([
      'api:update',
      'org/api',
      '-f=test/resources/valid_api.json',
      '--visibility=unexpected'
    ])
    expect(error.message).to.equal('Expected --visibility=unexpected to be one of: public, private\n' +
      'See more help with --help')
  })

  it('runs api:update with unexpected value for required --published flag', async () => {
    const { error } = await runCommand([
      'api:update',
      'org/api',
      '-f=test/resources/valid_api.json',
      '--published=unexpected'
    ])
    expect(error.message).to.equal('Expected --published=unexpected to be one of: publish, unpublish\n' +
      'See more help with --help')
  })

  it('runs api:update with org identifier provided', async () => {
    const { error } = await runCommand(['api:update', 'owner', '-f=test/resources/valid_api.yaml'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})

describe('invalid api:update file issues', () => {
  it('runs api:update with file not found', async () => {
    const { error } = await runCommand(['api:update', `${validIdentifier}`, '-f=test/resources/missing_file.yaml'])
    expect(error.message).to.contain('File \'test/resources/missing_file.yaml\' not found')
  })

  it('runs api:update with incorrectly formatted file', async () => {
    const { error } = await runCommand([
      'api:update',
      `${validIdentifier}`,
      '--file=test/resources/invalid_format.yaml'
    ])
    expect(error.message).to.contain('There was a problem parsing test/resources/invalid_format.yaml.')
  })

  it('runs api:update with file missing version', async () => {
    const { error } = await runCommand(['api:update', 'org/api', '--file=test/resources/missing_version.yaml'])
    expect(error.message).to.contain('Cannot determine version from file')
  })
})

describe('invalid api:update', () => {
  it('runs api:update with API version not found', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/1.0.0')
      .reply(404, '{"code": 404, "message": "Unknown API org/api/1.0.0"}')

    const { error } = await runCommand(['api:update', `${validIdentifier}`, '-f=test/resources/valid_api.yaml'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:update with error retrieving API version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/1.0.0')
      .reply(500, '{"code": 500, "message": "Error"}')

    const { error } = await runCommand(['api:update', `${validIdentifier}`, '-f=test/resources/valid_api.yaml'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:update with error on updating API', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/1.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=1.0.0')
      .reply(400, '{"code": 400, "error": "Bad Request"}')

    const { error } = await runCommand(['api:update', `${validIdentifier}`, '--file=test/resources/valid_api.json'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('error shows as update failed and publish and setdefault are not executed', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/1.0.0')
      .reply(404, '{"code": 404, "message": "Unknown API org/api/1.0.0"}')

    const { error } = await runCommand([
      'api:update',
      `${validIdentifier}`,
      '-f=test/resources/valid_api.yaml',
      '--published=publish',
      '--setdefault'
    ])
    expect(error.message).to.contain('Unknown API org/api/1.0.0')
  })

  it('error shows as publish failed and setdefault is not executed', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/1.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=1.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .put('/org/api/1.0.0/settings/lifecycle')
      .reply(500, '{ "code": 500, "message": "An error occurred. Publishing API failed"}')

    const { error } = await runCommand([
      'api:update',
      `${validIdentifier}`,
      '-f=test/resources/valid_api.yaml',
      '--setdefault',
      '--published=publish'
    ])
    expect(error.message).to.contain('An error occurred. Publishing API failed')
  })

  it('error shows as setdefault failed', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/1.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=1.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .put('/org/api/1.0.0/settings/lifecycle', { published: true })
      .reply(200)
    nock(`${shubUrl}/apis`)
      .put('/org/api/settings/default', { version: '1.0.0' })
      .reply(500, '{ "code": 500, "message": "An error occurred. Setting default version failed"}')

    const { error } = await runCommand([
      'api:update',
      `${validIdentifier}`,
      '-f=test/resources/valid_api.yaml',
      '--published=publish',
      '--setdefault'
    ])
    expect(error.message).to.contain('An error occurred. Setting default version failed')
  })

  it('error shows as no flag is provided', async () => {
    stubConfig(shubUrl)

    const { error } = await runCommand(['api:update', 'org/api/2.0.0'])
    expect(error.message).to.contain('No updates specified')
  })
})

describe('valid api:update', () => {
  it('runs api:update with YAML file', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/1.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=1.0.0')
      .reply(200)

    const { stdout, error } = await runCommand(['api:update', `${validIdentifier}`, '-f=test/resources/valid_api.yaml'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(`Updated API ${validIdentifier}`)
  })

  it('runs api:update with JSON file, version read from file', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/2.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=2.0.0')
      .reply(200)

    const { stdout, error } = await runCommand(['api:update', 'org/api', '-f=test/resources/valid_api.json'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated API org/api/2.0.0')
  })

  it('runs api:update to set API public', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/2.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=2.0.0&isPrivate=false')
      .reply(200)

    const { stdout, error } = await runCommand([
      'api:update',
      'org/api',
      '-f=test/resources/valid_api.json',
      '--visibility=public'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated API org/api/2.0.0')
  })

  it('runs api:update to set API private', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/2.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=2.0.0&isPrivate=true')
      .reply(200)

    const { stdout, error } = await runCommand([
      'api:update',
      'org/api',
      '-f=test/resources/valid_api.json',
      '--visibility=private'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated API org/api/2.0.0')
  })

  it('runs api:update to set API public without a version arg', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/settings/default')
      .reply(200, { version: '2.0.0' })
    nock(`${shubUrl}/apis`)
      .put('/org/api/2.0.0/settings/private', { private: false })
      .reply(200)

    const { stdout, error } = await runCommand(['api:update', 'org/api', '--visibility=public'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated visibility of org/api/2.0.0 to public')
  })

  it('runs api:update to set API private without file flag', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/settings/default')
      .reply(200, { version: '2.0.0' })
    nock(`${shubUrl}/apis`)
      .put('/org/api/2.0.0/settings/private', { private: true })
      .reply(200)

    const { stdout, error } = await runCommand(['api:update', 'org/api/2.0.0', '--visibility=private'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated visibility of org/api/2.0.0 to private')
  })

  it('runs api:update to publish API', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/2.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=2.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .put('/org/api/2.0.0/settings/lifecycle', { published: true })
      .reply(200)

    const { stdout, error } = await runCommand([
      'api:update',
      'org/api',
      '-f=test/resources/valid_api.json',
      '--published=publish'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated API org/api/2.0.0')
    expect(stdout).to.contain('Published API org/api/2.0.0')
  })

  it('runs api:update to unpublish API', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/2.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=2.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .put('/org/api/2.0.0/settings/lifecycle', { published: false })
      .reply(200)

    const { stdout, error } = await runCommand([
      'api:update',
      'org/api',
      '-f=test/resources/valid_api.json',
      '--published=unpublish'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated API org/api/2.0.0')
    expect(stdout).to.contain('Unpublished API org/api/2.0.0')
  })

  it('runs api:update to set default version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/2.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=2.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .put('/org/api/settings/default', { version: '2.0.0' })
      .reply(200)

    const { stdout, error } = await runCommand([
      'api:update',
      'org/api',
      '-f=test/resources/valid_api.json',
      '--setdefault'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated API org/api/2.0.0')
    expect(stdout).to.contain('Default version of org/api set to 2.0.0')
  })

  it('runs api:update to set API public, publish API, and set the default version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/settings/default')
      .reply(200, { version: '2.0.0' })
    nock(`${shubUrl}/apis`)
      .put('/org/api/2.0.0/settings/private', { private: false })
      .reply(200)
    nock(`${shubUrl}/apis`)
      .put('/org/api/settings/default', { version: '2.0.0' })
      .reply(200)
    nock(`${shubUrl}/apis`)
      .put('/org/api/2.0.0/settings/lifecycle', { published: true })
      .reply(200)

    const { stdout, error } = await runCommand([
      'api:update',
      'org/api/2.0.0',
      '--visibility=public',
      '--published=publish',
      '--setdefault'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated visibility of org/api/2.0.0 to public')
    expect(stdout).to.contain('Published API org/api/2.0.0')
    expect(stdout).to.contain('Default version of org/api set to 2.0.0')
  })

  it('runs api:update to set API public, unpublish API, and set the default version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/settings/default')
      .reply(200, { version: '2.0.0' })
    nock(`${shubUrl}/apis`)
      .put('/org/api/2.0.0/settings/private', { private: false })
      .reply(200)
    nock(`${shubUrl}/apis`)
      .put('/org/api/settings/default', { version: '2.0.0' })
      .reply(200)
    nock(`${shubUrl}/apis`)
      .put('/org/api/2.0.0/settings/lifecycle', { published: false })
      .reply(200)

    const { stdout, error } = await runCommand([
      'api:update',
      'org/api/2.0.0',
      '--visibility=public',
      '--published=unpublish',
      '--setdefault'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated visibility of org/api/2.0.0 to public')
    expect(stdout).to.contain('Unpublished API org/api/2.0.0')
    expect(stdout).to.contain('Default version of org/api set to 2.0.0')
  })

  it('runs api:update to set API public, publish API, and set the default version with file flag', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/2.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=2.0.0&isPrivate=false')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .put('/org/api/settings/default', { version: '2.0.0' })
      .reply(200)
    nock(`${shubUrl}/apis`)
      .put('/org/api/2.0.0/settings/lifecycle', { published: true })
      .reply(200)

    const { stdout, error } = await runCommand([
      'api:update',
      'org/api',
      '-f=test/resources/valid_api.json',
      '--visibility=public',
      '--published=publish',
      '--setdefault'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated API org/api/2.0.0 and visibility is set to public')
    expect(stdout).to.contain('Published API org/api/2.0.0')
    expect(stdout).to.contain('Default version of org/api set to 2.0.0')
  })

  it('runs api:update to publish API and set default version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/2.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=2.0.0')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .put('/org/api/2.0.0/settings/lifecycle', { published: true })
      .reply(200)
    nock(`${shubUrl}/apis`)
      .put('/org/api/settings/default', { version: '2.0.0' })
      .reply(200)

    const { stdout, error } = await runCommand([
      'api:update',
      'org/api',
      '-f=test/resources/valid_api.json',
      '--setdefault',
      '--published=publish'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated API org/api/2.0.0')
    expect(stdout).to.contain('Published API org/api/2.0.0')
    expect(stdout).to.contain('Default version of org/api set to 2.0.0')
  })

  it('runs api:update to publish API without file flag', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/settings/default')
      .reply(200, { version: '2.0.0' })
    nock(`${shubUrl}/apis`)
      .put('/org/api/2.0.0/settings/lifecycle', { published: true })
      .reply(200)

    const { stdout, error } = await runCommand(['api:update', 'org/api/2.0.0', '--published=publish'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Published API org/api/2.0.0')
  })

  it('runs api:update to unpublish API without file flag', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/settings/default')
      .reply(200, { version: '2.0.0' })
    nock(`${shubUrl}/apis`)
      .put('/org/api/2.0.0/settings/lifecycle', { published: false })
      .reply(200)

    const { stdout, error } = await runCommand(['api:update', 'org/api/2.0.0', '--published=unpublish'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Unpublished API org/api/2.0.0')
  })

  it('runs api:update to set default version without file flag', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/settings/default')
      .reply(200, { version: '2.0.0' })
    nock(`${shubUrl}/apis`)
      .put('/org/api/settings/default', { version: '2.0.0' })
      .reply(200)

    const { stdout, error } = await runCommand(['api:update', 'org/api/2.0.0', '--setdefault'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Default version of org/api set to 2.0.0')
  })
})
