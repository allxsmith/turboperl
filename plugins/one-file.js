// Preview only: packs the site's script into one file with a fixed name, so a preview is a handful of files.
module.exports = () => ({
  name: 'one-file',
  configureWebpack: (config, isServer, {currentBundler}) => isServer ? {} : {
    optimization: {splitChunks: false, runtimeChunk: false},
    output: {filename: 'assets/js/[name].js', chunkFilename: 'assets/js/[name].js'},
    plugins: [new currentBundler.instance.optimize.LimitChunkCountPlugin({maxChunks: 1})],
  },
});
