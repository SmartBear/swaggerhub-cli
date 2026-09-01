const { CLIError } = require('@oclif/core').Errors
const { hasJsonStructure } = require('./general')
const yaml = require('js-yaml')
const fsExtra = require('fs-extra')
const { existsSync, readFileSync } = fsExtra
const { errorMsg } = require('../template-strings')

const BYTES_PER_MB = 1024 * 1024
const MAX_SPEC_SIZE_MB = 10
const MAX_SPEC_SIZE_BYTES = MAX_SPEC_SIZE_MB * BYTES_PER_MB

const specVersionToSpecification = specVersion => {
  if (/2.0$/.test(specVersion))
    return 'openapi-2.0'
  if (/2.\d+.\d+$/.test(specVersion))
    return 'asyncapi-2.x.x'
  if (/3.1.\d+$/.test(specVersion))
    return 'openapi-3.1.0'
  return 'openapi-3.0.0'
}

const getSpecification = ({ swagger, openapi, asyncapi }) => {
  if (!swagger && !openapi && !asyncapi) {
    throw new CLIError(errorMsg.cannotParseSpecification())
  }
  const specVersion = [swagger, openapi, asyncapi].filter(version => Boolean(version))[0]
  return specVersionToSpecification(specVersion)
}

const getVersion = definition => {
  if (definition.info && definition.info.version) {
    return definition.info.version
  }
  throw new CLIError(errorMsg.cannotParseVersion())
}

const parseDefinition = filename => {
  if (!existsSync(filename)) {
    throw new CLIError(errorMsg.fileNotFound({ filename }))
  }
  const { size } = fsExtra.statSync(filename)
  if (size > MAX_SPEC_SIZE_BYTES) {
    throw new CLIError(errorMsg.fileTooLarge({ filename, maxSizeMB: MAX_SPEC_SIZE_MB }))
  }
  const file = readFileSync(filename)
  if (file.length === 0) {
    throw new CLIError(errorMsg.fileIsEmpty({ filename }))
  }
  try {
    return hasJsonStructure(file) ? JSON.parse(file) : yaml.load(file) 
  } catch (e) {
    throw new CLIError(errorMsg.cannotParseDefinition({ filename, e: JSON.stringify(e.message).replace(/\\n/g, '\n') }))
  }
}

module.exports = {
  getSpecification,
  getVersion,
  parseDefinition,
}