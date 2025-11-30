const express = require("express");
const app = express();
const path = require("path");
const hbs = require("hbs");
const collection = require("./mongodb");
const session = require("express-session");

const templatePath = path.join(__dirname, '../templates');
app.use(express.static(path.join(__dirname, '../public')));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use(session({
    secret: 'your-secret-key-here-change-this',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 } 
}));

app.set("view engine", "hbs");
app.set("views", templatePath);

hbs.registerHelper('formatDate', function(date) {
    if (!date) return 'N/A';
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
});

hbs.registerHelper('substring', function(str, start, end) {
    if (!str) return '';
    return str.substring(start, end).toUpperCase();
});

function isAuthenticated(req, res, next) {
    if (req.session.user) {
        return next();
    }
    res.redirect('/login');
}

function redirectIfAuthenticated(req, res, next) {
    if (req.session.user) {
        return res.redirect('/home');
    }
    next();
}

app.get("/", (req, res) => {
    res.render("index");
});

app.get("/login", redirectIfAuthenticated, (req, res) => {
    res.render("login", { error: null, success: null });
});

app.get("/signup", redirectIfAuthenticated, (req, res) => {
    res.render("signup", { error: null });
});

app.post("/signup", async (req, res) => {
    try {
        const { name, email, phone, password, confirmPassword } = req.body;

        if (!name || !email || !phone || !password || !confirmPassword) {
            return res.render("signup", { error: "All fields are required!" });
        }

        if (password !== confirmPassword) {
            return res.render("signup", { error: "Passwords do not match!" });
        }

        if (password.length < 6) {
            return res.render("signup", { error: "Password must be at least 6 characters long!" });
        }

        const existingUser = await collection.findOne({ email: email });
        if (existingUser) {
            return res.render("signup", { error: "Email already registered. Please login!" });
        }

        const data = {
            name: name,
            email: email,
            phone: phone,
            password: password, 
            registrationDate: new Date()
        };

        await collection.insertMany([data]);
        console.log("Signup successful:", data);

        res.render("login", { 
            success: "Registration successful! Please login.", 
            error: null 
        });

    } catch (err) {
        console.log("Error during signup:", err);
        res.render("signup", { error: "Signup failed. Please try again!" });
    }
});

app.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.render("login", { 
                error: "Email and password are required!", 
                success: null 
            });
        }

        const user = await collection.findOne({ email: email });

        if (!user) {
            return res.render("login", { 
                error: "Invalid email or password!", 
                success: null 
            });
        }

        if (user.password !== password) {
            return res.render("login", { 
                error: "Invalid email or password!", 
                success: null 
            });
        }

        req.session.user = {
            id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            registrationDate: user.registrationDate
        };

        res.redirect("/home");

    } catch (err) {
        console.log("Error during login:", err);
        res.render("login", { 
            error: "Login failed. Please try again!", 
            success: null 
        });
    }
});

app.get("/home", isAuthenticated, (req, res) => {
    res.render("home", {
        name: req.session.user.name,
        email: req.session.user.email,
        phone: req.session.user.phone,
        registrationDate: req.session.user.registrationDate
    });
});

app.post("/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.log("Error destroying session:", err);
        }
        res.redirect("/login");
    });
});

app.use((req, res) => {
    res.status(404).send("Page not found!");
});

app.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});