import bcrypt from "bcrypt";

const password = "Sumit@123";

const hash = await bcrypt.hash(password, 10);

console.log("Admin Password hash");
console.log(hash)