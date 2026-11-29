const jwt = require("jsonwebtoken")

function verifyToken(req, res, next){

    try {
        const authToken = req.headers.authorization.split(" ")[1]

        const payload = jwt.verify(authToken, process.env.TOKEN_SECRET)

        req.payload = payload 

        next()

    } catch (error) {

        res.status(401).json({message: "Token not valid or doesn't exist"})
    }
}

function isStaff(req, res, next) {
    if (req.payload.role !== "staff") {
        res.status(403).json({ message: "Access denied" });
        return;
    }

    next();
}

module.exports = {
    verifyToken, 
    isStaff
}
