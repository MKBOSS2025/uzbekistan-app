const { contextBridge } = require('electron'); contextBridge.exposeInMainWorld('triad',{version:'0.1.0'})
