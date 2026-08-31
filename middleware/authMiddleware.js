// ইউজার লগইন করেছে কিনা চেক করে
exports.isAuthenticated = (req, res, next) => {
    if (req.session.user) {
        next(); // লগইন করা আছে, এগিয়ে যাও
    } else {
        res.status(401).json({ success: false, message: 'লগইন করুন প্রথমে' });
    }
};

// নির্দিষ্ট role চেক করে (admin/driver/student)
exports.hasRole = (role) => {
    return (req, res, next) => {
        if (req.session.user && req.session.user.role === role) {
            next(); // সঠিক role, এগিয়ে যাও
        } else {
            res.status(403).json({ success: false, message: 'এই পেজে ঢোকার অনুমতি নেই' });
        }
    };
};