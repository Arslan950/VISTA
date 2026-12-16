import {Router} from  "express"
import { verifyAccessToken } from "../../middleware/auth.middleware.js";
import { addProduct , getProducts , removeProduct , updateProductInfo} from "./inventory.controller.js";
const router = Router();

router.route("/add-product").post(verifyAccessToken,addProduct);

router.route("/products-list").get(verifyAccessToken,getProducts);

router.route("/remove-product/:productID").delete(verifyAccessToken,removeProduct);

router.route("/update-product/:productId").patch(verifyAccessToken,updateProductInfo);

export default router ;
