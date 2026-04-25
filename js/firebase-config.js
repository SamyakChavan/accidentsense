// Your Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyCMeOxpCY-7SHK0PBvtM0KIa6C1PsJx_-o",
    authDomain: "yolo-llama-accidentsense.firebaseapp.com",
    projectId: "yolo-llama-accidentsense",
    storageBucket: "yolo-llama-accidentsense.firebasestorage.app",
    messagingSenderId: "18431731377",
    appId: "1:18431731377:web:1abf6b1b2a986292e42490",
    measurementId: "G-ZP27D7DYCF",
    databaseURL: "https://yolo-llama-accidentsense-default-rtdb.firebaseio.com/"  // Add Realtime DB URL
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize services
const auth = firebase.auth();
const database = firebase.database();  // Realtime Database
const storage = firebase.storage();

// Enable persistence for auth
auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL)
    .catch(error => console.log("Persistence error:", error));

console.log("Firebase initialized with Realtime Database!");