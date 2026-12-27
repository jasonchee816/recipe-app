const { spawnSync } = require('node:child_process');
const path = require('node:path');

function installPods({
    platform = process.platform,
    skip = process.env.SKIP_POD_INSTALL === '1',
} = {}) {
    if (platform !== 'darwin' || skip) {
        return 0;
    }

    const result = spawnSync('bundle', ['exec', 'pod', 'install'], {
        cwd: path.resolve(__dirname, '../ios'),
        stdio: 'inherit',
    });

    if (result.error) {
        console.error(`Unable to install iOS pods: ${result.error.message}`);
    }

    return result.status ?? 1;
}

module.exports = { installPods };

if (require.main === module) {
    process.exitCode = installPods();
}
