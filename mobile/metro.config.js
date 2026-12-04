// Permite importar ../src/lib (curva ABC e endereçamento) e ../data/anexoA.json da raiz do repositório.
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");
const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname, "..")];
module.exports = config;
