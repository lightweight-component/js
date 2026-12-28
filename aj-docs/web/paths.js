export const join = (parent, name) => parent ? parent + '/' + name : name
export const parentOf = path => path.split('/').slice(0,-1).join('/')
