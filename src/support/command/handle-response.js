import { Errors } from '@oclif/core'
import { hasJsonStructure, isError } from '../../utils/general.js'
import { errorMsg } from '../../template-strings/index.js'

const { CLIError } = Errors

const parseResponse = response => new Promise(resolve => {

  const resolveContent = content => resolve({
    status: response.status,
    ok: response.ok,
    content,
  })

  const contentType = response.headers?.get('content-type') || ''
  if (contentType.includes('application/zip')) {
    response.arrayBuffer().then(buf => resolveContent(Buffer.from(buf)))
  } else {
    response.text().then(resolveContent)
  }
})

const checkForErrors = ({ resolveStatus = [] } = {}) => response => {
  if (resolveStatus.includes(response.status) || response.ok) {
    return Promise.resolve(response)
  }

  return Promise.reject(response)
}

const filterResponseMessaging = response => {
  if (response.status === 403) {
    return Promise.reject(response)
  }

  return Promise.resolve(response)
}

const getResponseContent = async ({ content } = {}) => {
  content = await content
  if (!content) {
    throw new CLIError(errorMsg.noContentField())
  }  
  return content
}

const parseContent = content => {
  const { message, error } = JSON.parse(content)
  return message || error
}

const parseResponseError = ({ content }) => hasJsonStructure(content)
  ? parseContent(content)
  : errorMsg.unknown()

const handleErrors = error => {
  const cliError = isError(error) ? error.message : parseResponseError(error)
  if (hasJsonStructure(cliError)) {
    return handleErrors({ content: cliError })
  }

  throw new CLIError(cliError)
}

export {
  parseResponse,
  checkForErrors,
  getResponseContent,
  handleErrors,
  filterResponseMessaging
}