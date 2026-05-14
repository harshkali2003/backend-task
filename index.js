require("dotenv").config()
const express = require("express")
const connectDb = require("./config/db.config")
const app = express()

const User = require("./routes/user.routes")

connectDb()

app.use(express.json())

app.use("/user" , User)

app.listen(process.env.PORT , () => {
    console.log(`Port is running on ${process.env.PORT}`)
})
