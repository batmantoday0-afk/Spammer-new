let version = "1.2.1";
// Version counter

// Importing required packages
const { Client, WebhookClient } = require("discord.js-selfbot-v13");
const fs = require("fs-extra");
const chalk = require("chalk");
const { tokens } = require("./tokens.js");
const keepAlive = require("./server.js");

keepAlive();

// Deciding which config to use
const config = process.env.CONFIG
  ? JSON.parse(process.env.CONFIG)
  : require("./config.json");
let log;
if (config?.Logging?.LogWebhook?.length > 25) {
  log = new WebhookClient({ url: config.Logging.LogWebhook });
}

if (!tokens || !Array.isArray(tokens) || tokens.length === 0) {
  throw new Error(`Unable to find valid tokens.`);
}

// Replit .env check
if (process.env.REPLIT_DB_URL && (!process.env.TOKENS || !process.env.CONFIG))
  console.log(
    `You are running on replit, please use it's secret feature, to prevent your tokens and webhook from being stolen and misused.\nCreate a secret variable called "CONFIG" for your config, and a secret variable called "TOKENS" for your tokens.`
  );

// Main function which handles the actual spamming
async function Login(token) {
  // Checks to see if the values are valid
  if (!token) {
    console.log(
      chalk.redBright("You must specify a (valid) token.")
    );
    return;
  }

  // Initiating the djs-selfbot client and logging in
  const client = new Client({ checkUpdate: false, readyStatus: false });

  client.login(token).catch(() => {
    console.log(
      `Failed to login with token "${chalk.red(
        token
      )}"! Please check if the token is valid.`
    );
  });

  // Ready event which starts the spammer
  client.on("ready", async () => {
    console.log(`Logged in to ` + chalk.red(client.user.tag) + `!`);
    client.user.setStatus("invisible");

    // Auto-detect channels named "spam"
    let spamChannels = [];
    client.guilds.cache.forEach(guild => {
      // Look for text channels named 'spam' (case sensitive usually, but exact match "spam")
      const channel = guild.channels.cache.find(
        c => c.name === "spam" && (c.type === "GUILD_TEXT" || c.type === 0)
      );
      if (channel) {
        spamChannels.push(channel);
        console.log(chalk.green(`Found #spam channel in guild: ${guild.name}`));
      }
    });

    if (spamChannels.length === 0) {
      console.log(chalk.yellow(`No channels named "spam" found for ${client.user.tag}`));
      return;
    }

    const messages = fs
      .readFileSync("./data/messages.txt", "utf-8")
      .split("\n");

    let currentChannelIndex = 0;

    async function spamLoop() {
      const channel = spamChannels[currentChannelIndex];

      // Send a batch of messages (e.g., 5) before switching channels to look slightly more human
      for (let i = 0; i < 5; i++) {
        const message = messages[Math.floor(Math.random() * messages.length)];

        try {
          const sentMessage = await channel.send(message);

          // Check if delete is set to true in config
          if (config.Deleting.Delete) {
            setTimeout(() => {
              sentMessage
                .delete()
                .catch((err) =>
                  // Silent fail on delete often preferred to avoid console spam
                  config.debug && console.log(chalk.red("Failed to delete message:", err))
                );
            }, parseInt(config.Deleting.DeleteSpeed, 10));
          }
        } catch (err) {
          console.log(chalk.red(`Failed to send message in ${channel.guild.name}: ${err.message}`));
        }

        await new Promise((resolve) =>
          setTimeout(resolve, config.Spamming.SpamSpeed)
        );
      }

      // Rotate to the next found channel
      currentChannelIndex = (currentChannelIndex + 1) % spamChannels.length;

      // If we only have 1 channel, or just to be safe, small pause before loop continues immediately
      if (spamChannels.length <= 1) await new Promise((resolve) => setTimeout(resolve, 1000));

      spamLoop();
    }

    spamLoop();
  });
}

// Function that runs the main function with every available token
async function start() {
  console.log(
    chalk.greenBright(`[${version}]`),
    chalk.bold.white(`Spammer by`),
    chalk.cyan(`@kyan0045`)
  );

  // Adjusted loop for simple token array
  for (const token of tokens) {
    await Login(token);
  }

  if (log)
    embed = {
      title: `Started!`,
      url: "https://github.com/kyan0045/Spammer",
      description: `Found ${tokens.length} tokens!`,
      color: "#5cf7a9",
      timestamp: new Date(),
      footer: {
        text: "Spammer by @kyan0045",
        icon_url: "https://avatars.githubusercontent.com/u/84374752?v=4",
      },
    };
  log?.send({
    username: "Spammer Logs",
    avatarURL: "https://avatars.githubusercontent.com/u/84374752?v=4",
    embeds: [embed],
  });
}

// Error handling
process.on("unhandledRejection", (reason, p) => {
  if (config.debug) {
    console.log(" [Anti Crash] >>  Unhandled Rejection/Catch");
    console.log(reason, p);
  }
});
process.on("uncaughtException", (e, o) => {
  if (config.debug) {
    console.log(" [Anti Crash] >>  Uncaught Exception/Catch");
    console.log(e, o);
  }
});
process.on("uncaughtExceptionMonitor", (err, origin) => {
  if (config.debug) {
    console.log(" [AntiCrash] >>  Uncaught Exception/Catch (MONITOR)");
    console.log(err, origin);
  }
});
process.on("multipleResolves", (type, promise, reason) => {
  if (config.debug) {
    console.log(" [AntiCrash] >>  Multiple Resolves");
    console.log(type, promise, reason);
  }
});

// Starting the program
start();