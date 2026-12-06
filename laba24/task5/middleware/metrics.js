const metrics = { requests: {}, total: 0, errors: 0 };

function record(method, path, status) {
    metrics.total++;
    const key = `${method} ${path} ${status}`;
    metrics.requests[key] = (metrics.requests[key] || 0) + 1;
    if (status >= 500) metrics.errors++;
}

function prometheusFormat() {
    let out = '# HELP http_requests_total\n# TYPE http_requests_total counter\n';
    for (const [key, count] of Object.entries(metrics.requests)) {
        const [method, path, status] = key.split(' ');
        out += `http_requests_total{method="${method}",path="${path}",status="${status}"} ${count}\n`;
    }
    out += `\n# HELP app_errors_total\n# TYPE app_errors_total counter\napp_errors_total ${metrics.errors}\n`;
    out += `\n# HELP app_uptime_seconds\n# TYPE app_uptime_seconds gauge\napp_uptime_seconds ${Math.floor(process.uptime())}\n`;
    return out;
}

module.exports = { record, prometheusFormat };