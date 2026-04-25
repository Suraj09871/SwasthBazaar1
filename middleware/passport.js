const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User');

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(new GoogleStrategy({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: `${process.env.SITE_URL || 'http://localhost:3000'}/api/auth/google/callback`,
      passReqToCallback: false
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails && profile.emails[0] ? profile.emails[0].value : null;
        if (!email) return done(new Error('No email from Google'), null);

        // Check if user with this Google ID already exists
        let user = await User.findOne({ googleId: profile.id });

        if (!user) {
          // Check if email already registered via email/password
          user = await User.findOne({ email: email.toLowerCase() });
          if (user) {
            // Link Google account to existing user
            user.googleId = profile.id;
            user.provider = 'google';
            if (!user.avatar && profile.photos && profile.photos[0]) {
              user.avatar = profile.photos[0].value;
            }
            await user.save();
          } else {
            // Create brand new user from Google profile
            const nameParts = profile.displayName ? profile.displayName.split(' ') : ['User', ''];
            user = await User.create({
              firstName: nameParts[0] || profile.name?.givenName || 'User',
              lastName: nameParts.slice(1).join(' ') || profile.name?.familyName || '',
              email: email.toLowerCase(),
              googleId: profile.id,
              provider: 'google',
              avatar: profile.photos && profile.photos[0] ? profile.photos[0].value : ''
            });
          }
        }

        return done(null, user);
      } catch (err) {
        console.error('Google strategy error:', err);
        return done(err, null);
      }
    }
  ));
  console.log('✅ Google OAuth strategy registered');
} else {
  console.warn('⚠️ Google OAuth not configured — GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET missing');
}

// Not used with session: false, but required by passport
passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});

module.exports = passport;
