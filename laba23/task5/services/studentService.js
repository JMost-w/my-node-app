// services/studentService.js
module.exports = (dao) => ({
    list: (opts) => dao.findAll(opts),
    get: (id) => dao.findById(id),
    create: (data) => dao.create(data),
    update: (id, data) => dao.update(id, data),
    remove: (id) => dao.delete(id),
    search: (q) => dao.search(q),
    stats: () => dao.getStats(),
    batch: (docs, client) => dao.batchCreate(docs, client)
});