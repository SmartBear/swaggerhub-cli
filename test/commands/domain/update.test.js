import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../helpers/index.js'
const validIdentifier = 'org/domain/1.0.0'
const shubUrl = 'https://test-api.swaggerhub.com'

describe('invalid domain:update command issues', () => {
  it('runs domain:update with no identifier provided', async () => {
    const { error } = await runCommand(['domain:update'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:update with no required --file flag', async () => {
    const { error } = await runCommand(['domain:update', 'invalid'])
    expect(error).to.exist
    expect(error?.message).to.contain('No updates specified')
  })

  it('runs domain:update with no required --visibility flag', async () => {
    const { error } = await runCommand([
      'domain:update',
      'org/domain',
      '-f=test/resources/valid_domain.json',
      '--visibility'
    ])
    expect(error).to.exist
    expect(error?.message).to.equal('Flag --visibility expects one of these values: public, private')
  })

  it('runs domain:update with unexpected value for required --visibility flag', async () => {
    const { error } = await runCommand([
      'domain:update',
      'org/domain',
      '-f=test/resources/valid_domain.json',
      '--visibility=unexpected'
    ])
    expect(error).to.exist
    expect(error?.message).to.equal('Expected --visibility=unexpected to be one of: public, private\n' +
      'See more help with --help')
  })

  it('runs domain:update with unexpected value for required --published flag', async () => {
    const { error } = await runCommand([
      'domain:update',
      'org/domain',
      '-f=test/resources/valid_domain.json',
      '--published=unexpected'
    ])
    expect(error).to.exist
    expect(error?.message).to.equal('Expected --published=unexpected to be one of: publish, unpublish\n' +
      'See more help with --help')
  })

  it('runs domain:update with org identifier provided', async () => {
    const { error } = await runCommand(['domain:update', 'owner', '-f=test/resources/valid_domain.yaml'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})

describe('invalid domain:update file issues', () => {
  it('runs domain:update with file not found', async () => {
    const { error } = await runCommand(['domain:update', `${validIdentifier}`, '-f=test/resources/missing_file.yaml'])
    expect(error).to.exist
    expect(error?.message).to.contain('File \'test/resources/missing_file.yaml\' not found')
  })

  it('runs domain:update with incorrectly formatted file', async () => {
    const { error } = await runCommand([
      'domain:update',
      `${validIdentifier}`,
      '--file=test/resources/invalid_format.yaml'
    ])
    expect(error).to.exist
    expect(error?.message).to.contain('There was a problem parsing test/resources/invalid_format.yaml.')
  })

  it('runs domain:update with file missing version', async () => {
    const { error } = await runCommand(['domain:update', 'org/domain', '--file=test/resources/missing_version.yaml'])
    expect(error).to.exist
    expect(error?.message).to.contain('Cannot determine version from file')
  })
})

describe('invalid domain:update', () => {
  it('runs domain:update with domain version not found', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.0.0')
      .reply(404, '{"code": 404, "message": "Unknown domain org/domain/1.0.0"}')

    const { error } = await runCommand(['domain:update', `${validIdentifier}`, '-f=test/resources/valid_domain.yaml'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:update with error retrieving domain version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.0.0')
      .reply(500, '{"code": 500, "message": "Error"}')

    const { error } = await runCommand(['domain:update', `${validIdentifier}`, '-f=test/resources/valid_domain.yaml'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:update with error on updating domain', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.0.0')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.0.0')
      .reply(400, '{"code": 400, "error": "Bad Request"}')

    const { error } = await runCommand([
      'domain:update',
      `${validIdentifier}`,
      '--file=test/resources/valid_domain.json'
    ])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('error shows as update failed and publish and setdefault are not executed', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.0.0')
      .reply(404, '{"code": 404, "message": "Unknown domain org/domain/1.0.0"}')

    const { error } = await runCommand([
      'domain:update',
      `${validIdentifier}`,
      '-f=test/resources/valid_domain.yaml',
      '--published=publish',
      '--setdefault'
    ])
    expect(error).to.exist
    expect(error?.message).to.contain('Unknown domain org/domain/1.0.0')
  })

  it('error shows as publish failed and setdefault is not executed', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.0.0')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.0.0')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.0.0/settings/lifecycle')
      .reply(500, '{ "code": 500, "message": "An error occurred. Publishing domain failed"}')

    const { error } = await runCommand([
      'domain:update',
      `${validIdentifier}`,
      '-f=test/resources/valid_domain.yaml',
      '--setdefault',
      '--published=publish'
    ])
    expect(error).to.exist
    expect(error?.message).to.contain('An error occurred. Publishing domain failed')
  })

  it('error shows as setdefault failed', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.0.0')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.0.0')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.0.0/settings/lifecycle', { published: true })
      .reply(200)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/settings/default', { version: '1.0.0' })
      .reply(500, '{ "code": 500, "message": "An error occurred. Setting default version failed"}')

    const { error } = await runCommand([
      'domain:update',
      `${validIdentifier}`,
      '-f=test/resources/valid_domain.yaml',
      '--published=publish',
      '--setdefault'
    ])
    expect(error).to.exist
    expect(error?.message).to.contain('An error occurred. Setting default version failed')
  })

  it('error shows as no flag is provided', async () => {
    stubConfig(shubUrl)

    const { error } = await runCommand(['domain:update', 'org/domain/2.0.0'])
    expect(error).to.exist
    expect(error?.message).to.contain('No updates specified')
  })
})

describe('valid domain:update', () => {
  it('runs domain:update with YAML file', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.0.0')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.0.0')
      .reply(200)

    const { stdout, error } = await runCommand([
      'domain:update',
      `${validIdentifier}`,
      '-f=test/resources/valid_domain.yaml'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain(`Updated domain ${validIdentifier}`)
  })

  it('runs domain:update with JSON file, version read from file', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.2.3')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.2.3')
      .reply(200)

    const { stdout, error } = await runCommand(['domain:update', 'org/domain', '-f=test/resources/valid_domain.json'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated domain org/domain/1.2.3')
  })

  it('runs domain:update to set domain public', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.2.3')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.2.3&isPrivate=false')
      .reply(200)

    const { stdout, error } = await runCommand([
      'domain:update',
      'org/domain',
      '-f=test/resources/valid_domain.json',
      '--visibility=public'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated domain org/domain/1.2.3')
  })

  it('runs domain:update to set domain private', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.2.3')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.2.3&isPrivate=true')
      .reply(200)

    const { stdout, error } = await runCommand([
      'domain:update',
      'org/domain',
      '-f=test/resources/valid_domain.json',
      '--visibility=private'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated domain org/domain/1.2.3')
  })

  it('runs domain:update to set domain public without a version arg', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/settings/default')
      .reply(200, { version: '2.0.0' })
    nock(`${shubUrl}/domains`)
      .put('/org/domain/2.0.0/settings/private', { private: false })
      .reply(200)

    const { stdout, error } = await runCommand(['domain:update', 'org/domain', '--visibility=public'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated visibility of org/domain/2.0.0 to public')
  })

  it('runs domain:update to set domain private without file flag', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/settings/default')
      .reply(200, { version: '2.0.0' })
    nock(`${shubUrl}/domains`)
      .put('/org/domain/2.0.0/settings/private', { private: true })
      .reply(200)

    const { stdout, error } = await runCommand(['domain:update', 'org/domain/2.0.0', '--visibility=private'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated visibility of org/domain/2.0.0 to private')
  })

  it('runs domain:update to publish domain', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.2.3')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.2.3')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.2.3/settings/lifecycle', { published: true })
      .reply(200)

    const { stdout, error } = await runCommand([
      'domain:update',
      'org/domain',
      '-f=test/resources/valid_domain.json',
      '--published=publish'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated domain org/domain/1.2.3')
    expect(stdout).to.contain('Published domain org/domain/1.2.3')
  })

  it('runs domain:update to unpublish domain', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.2.3')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.2.3')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.2.3/settings/lifecycle', { published: false })
      .reply(200)

    const { stdout, error } = await runCommand([
      'domain:update',
      'org/domain',
      '-f=test/resources/valid_domain.json',
      '--published=unpublish'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated domain org/domain/1.2.3')
    expect(stdout).to.contain('Unpublished domain org/domain/1.2.3')
  })

  it('runs domain:update to set default version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.2.3')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.2.3')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/settings/default', { version: '1.2.3' })
      .reply(200)

    const { stdout, error } = await runCommand([
      'domain:update',
      'org/domain',
      '-f=test/resources/valid_domain.json',
      '--setdefault'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated domain org/domain/1.2.3')
    expect(stdout).to.contain('Default version of org/domain set to 1.2.3')
  })

  it('runs domain:update to set domain public, publish domain, and set the default version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/settings/default')
      .reply(200, { version: '2.0.0' })
    nock(`${shubUrl}/domains`)
      .put('/org/domain/2.0.0/settings/private', { private: false })
      .reply(200)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/settings/default', { version: '2.0.0' })
      .reply(200)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/2.0.0/settings/lifecycle', { published: true })
      .reply(200)

    const { stdout, error } = await runCommand([
      'domain:update',
      'org/domain/2.0.0',
      '--visibility=public',
      '--published=publish',
      '--setdefault'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated visibility of org/domain/2.0.0 to public')
    expect(stdout).to.contain('Published domain org/domain/2.0.0')
    expect(stdout).to.contain('Default version of org/domain set to 2.0.0')
  })

  it('runs domain:update to set domain public, unpublish domain, and set the default version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/settings/default')
      .reply(200, { version: '2.0.0' })
    nock(`${shubUrl}/domains`)
      .put('/org/domain/2.0.0/settings/private', { private: false })
      .reply(200)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/settings/default', { version: '2.0.0' })
      .reply(200)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/2.0.0/settings/lifecycle', { published: false })
      .reply(200)

    const { stdout, error } = await runCommand([
      'domain:update',
      'org/domain/2.0.0',
      '--visibility=public',
      '--published=unpublish',
      '--setdefault'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated visibility of org/domain/2.0.0 to public')
    expect(stdout).to.contain('Unpublished domain org/domain/2.0.0')
    expect(stdout).to.contain('Default version of org/domain set to 2.0.0')
  })

  it('runs domain:update to set domain public, publish domain, and set the default version ' +
    'with file flag', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.2.3')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.2.3&isPrivate=false')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/settings/default', { version: '1.2.3' })
      .reply(200)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.2.3/settings/lifecycle', { published: true })
      .reply(200)

    const { stdout, error } = await runCommand([
        'domain:update',
        'org/domain',
        '-f=test/resources/valid_domain.json',
        '--visibility=public',
        '--published=publish',
        '--setdefault'
      ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated domain org/domain/1.2.3 and visibility is set to public')
    expect(stdout).to.contain('Published domain org/domain/1.2.3')
    expect(stdout).to.contain('Default version of org/domain set to 1.2.3')
  })

  it('runs domain:update to publish domain and set default version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.2.3')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.2.3')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.2.3/settings/lifecycle', { published: true })
      .reply(200)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/settings/default', { version: '1.2.3' })
      .reply(200)

    const { stdout, error } = await runCommand([
        'domain:update', 
        'org/domain', 
        '-f=test/resources/valid_domain.json', 
        '--setdefault',
        '--published=publish'
      ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Updated domain org/domain/1.2.3')
    expect(stdout).to.contain('Published domain org/domain/1.2.3')
    expect(stdout).to.contain('Default version of org/domain set to 1.2.3')
  })

  it('runs domain:update to publish domain without file flag', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/settings/default')
      .reply(200, { version: '2.0.0' })
    nock(`${shubUrl}/domains`)
      .put('/org/domain/2.0.0/settings/lifecycle', { published: true })
      .reply(200)

    const { stdout, error } = await runCommand(['domain:update', 'org/domain/2.0.0', '--published=publish'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Published domain org/domain/2.0.0')
  })

  it('runs domain:update to unpublish domain without file flag', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/settings/default')
      .reply(200, { version: '2.0.0' })
    nock(`${shubUrl}/domains`)
      .put('/org/domain/2.0.0/settings/lifecycle', { published: false })
      .reply(200)

    const { stdout, error } = await runCommand(['domain:update', 'org/domain/2.0.0', '--published=unpublish'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Unpublished domain org/domain/2.0.0')
  })

  it('runs domain:update to set default version without file flag', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/settings/default')
      .reply(200, { version: '2.0.0' })
    nock(`${shubUrl}/domains`)
      .put('/org/domain/settings/default', { version: '2.0.0' })
      .reply(200)

    const { stdout, error } = await runCommand(['domain:update', 'org/domain/2.0.0', '--setdefault'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Default version of org/domain set to 2.0.0')
  })
})
