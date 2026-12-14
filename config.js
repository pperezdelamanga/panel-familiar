// Panel Familiar · configuración
// Estos datos no son secretos: lo que protege la información son las reglas de la base de datos
// (solo las cuentas que añadas en «permitidos» pueden leer y escribir).

window.PANEL_CONFIG = {
  // 1) Proyecto de Firebase PROPIO del panel (README, paso 1).
    firebase: {
    apiKey: "AIzaSyB93Nyw1D2LQUXQ2pxZSvc_05leJvKev8Q",
    authDomain: "panel-familiar-a5d60.firebaseapp.com",
    databaseURL: "https://panel-familiar-a5d60-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "panel-familiar-a5d60",
    storageBucket: "panel-familiar-a5d60.firebasestorage.app",
    messagingSenderId: "685665372631",
    appId: "1:685665372631:web:b295c08411a600a3476392"
  },

  // 2) Misión Saber (ya rellenado): el panel solo LEE la XP diaria de Darío y Hugo.
  saber: {
    apiKey: "AIzaSyDyxlOQKfodjH2fnyjPURyl0xzc9KdT0W0",
    authDomain: "mision-saber.firebaseapp.com",
    databaseURL: "https://mision-saber-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "mision-saber",
    storageBucket: "mision-saber.firebasestorage.app",
    messagingSenderId: "247251808348",
    appId: "1:247251808348:web:3cc43c0819eae666dd7699"
  }
};
