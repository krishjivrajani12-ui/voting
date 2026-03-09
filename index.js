const { Client, GatewayIntentBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
require('dotenv').config();
const express = require('express');

// Keep-Alive Server for Hosting
const app = express();
app.get('/', (req, res) => res.send('Bot is online!'));
app.listen(3000);

const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent]
});

const polls = new Map();

client.on('ready', () => {
    console.log(`✅ ${client.user.tag} is online. No Embeds, No Images.`);
});

client.on('messageCreate', async (message) => {
    if (message.author.bot || !message.content.startsWith('!eventpoll')) return;

    // JUST PLAIN TEXT - NO EMBED AT ALL
    const content = `**🗓️ UPCOMING SERVER EVENT**\n\n` +
                    `1. **PFP EVENT** (Votes: 0)\n` +
                    `2. **RAFFLE EVENT** (Votes: 0)\n\n` +
                    `📊 **Standing:** \`[░░░░░░░░░░░░░░░░░░░░] 0%\``;

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('v_pfp').setLabel('1. PFP EVENT').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('v_raffle').setLabel('2. RAFFLE EVENT').setStyle(ButtonStyle.Success)
    );

    const pollMessage = await message.channel.send({ content: content, components: [row] });
    polls.set(pollMessage.id, { pfp: new Set(), raffle: new Set() });
});

client.on('interactionCreate', async (interaction) => {
    if (!interaction.isButton()) return;

    const pollData = polls.get(interaction.message.id);
    if (!pollData) return interaction.reply({ content: "Poll data expired.", ephemeral: true });

    const userId = interaction.user.id;

    if (interaction.customId === 'v_pfp') {
        pollData.raffle.delete(userId);
        pollData.pfp.add(userId);
    } else if (interaction.customId === 'v_raffle') {
        pollData.pfp.delete(userId);
        pollData.raffle.add(userId);
    }

    const total = pollData.pfp.size + pollData.raffle.size;
    const pfpPercent = total === 0 ? 0 : Math.round((pollData.pfp.size / total) * 20);
    const progressBar = "█".repeat(pfpPercent) + "░".repeat(20 - pfpPercent);
    const percentageText = total === 0 ? 0 : Math.round((pollData.pfp.size / total) * 100);

    const updatedContent = `**🗓️ UPCOMING SERVER EVENT**\n\n` +
                           `1. **PFP EVENT** (Votes: ${pollData.pfp.size})\n` +
                           `2. **RAFFLE EVENT** (Votes: ${pollData.raffle.size})\n\n` +
                           `📊 **Standing:** \`[${progressBar}] ${percentageText}%\``;

    await interaction.update({ content: updatedContent });
});

client.login(process.env.TOKEN);