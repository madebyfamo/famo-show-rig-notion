# 🎬 FAMO Show Rig — Quick Reference

## 🚀 Most Useful Commands

### Daily Workflow
```bash
npm run qa       # 🔎 QA report (Hub + Content Pieces)
npm run audit    # ✅ Check everything is healthy
npm run stats    # 📊 See content progress
```

### When Things Need Fixing
```bash
npm run clean    # 🧹 Find archived items
npm run help     # ❓ See all commands
```

### Initial Setup (One-time)
```bash
npm run quicklinks  # Add quick links to Hub
npm run toc         # Add table of contents
npm run reparent    # Organize pages under Hub
npm run props       # Add database properties
npm run hub:intro   # Add Hub intro + section headings
npm run seed:piece  # Create template Content Piece
```

### Documentation
```bash
npm run docs:open   # Open AI implementation spec
```

## 🎯 VSCode Integration

### Tasks (Cmd+Shift+P → "Tasks: Run Task")
- 🔍 **Audit Workspace** - Quick health check
- 📊 **Content Stats** - See DoD completion
- 🧹 **Check Archived** - Find cleanup items

### Notion Extension (Already Installed!)
- **Cmd+Shift+P** → "Notion: Open Page"
- Browse your Notion workspace in VS Code
- No need to switch windows!

## 💡 Pro Tips

1. **Run audit weekly** - Catches configuration issues early
2. **Check stats before standups** - Know your progress
3. **Use VSCode tasks** - Faster than terminal commands
4. **Keep .env backed up** - It has all your IDs

## 🔗 Quick Links to Your Workspace

After running `npm run audit`, you'll see all your workspace URLs. 
Copy them here for quick reference:

- Hub: [Your URL here]
- Overview: [Your URL here]
- Content Pieces DB: [Your URL here]

---

💪 **You're all set! Happy notion-rigging!**
