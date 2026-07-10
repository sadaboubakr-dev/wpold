import re
content = open('src/components/G50.tsx').read()

# Replace the layout representation logic
old_layout_logic = r"\{/\* Layout representation: Clean vs Official \*/\}.*?(?=</div>\n          </div>\n        </div>\n      </div>\n    </>)"
# I need to match everything from Layout representation down to the end of the container.
