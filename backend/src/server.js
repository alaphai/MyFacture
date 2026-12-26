import dotenv from "dotenv";
dotenv.config();
import app from "./app.js";
import connectDB from "./config/db.js";

const PORT = process.env.PORT || 5000;
connectDB()
  .then(() => app.listen(PORT, () => console.log(`MyFacture API active sur http://localhost:${PORT}`)))
  .catch((error) => {
    console.error("Échec de connexion MongoDB :", error.message);
    process.exit(1);
  });
