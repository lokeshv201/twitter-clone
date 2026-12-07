CREATE TABLE user (
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(250) UNIQUE,
    password VARCHAR(250),
    name VARCHAR(250),
    gender VARCHAR(10)
);
CREATE TABLE tweet (
    tweet_id INTEGER PRIMARY KEY AUTOINCREMENT,
    tweet TEXT,
    user_id INTEGER,
    date_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES user(user_id)
);
CREATE TABLE follower (
    follower_id INTEGER PRIMARY KEY AUTOINCREMENT,
    follower_user_id INTEGER,
    following_user_id INTEGER,
    FOREIGN KEY (follower_user_id) REFERENCES user(user_id),
    FOREIGN KEY (following_user_id) REFERENCES user(user_id)
);
CREATE TABLE IF NOT EXISTS "like" (
    like_id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    tweet_id INTEGER,
    date_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES user(user_id),
    FOREIGN KEY (tweet_id) REFERENCES tweet(tweet_id)
);
CREATE TABLE reply (
    reply_id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    tweet_id INTEGER,
    reply TEXT,
    date_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES user(user_id),
    FOREIGN KEY (tweet_id) REFERENCES tweet(tweet_id)
);
