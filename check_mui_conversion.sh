#!/bin/bash
# Material UI Batch Conversion Helper Script
# This script helps identify patterns in files that need conversion

echo "===== Material UI Conversion Helper ====="
echo ""

# Function to check if file has been converted
check_converted() {
    local file=$1
    if grep -q "@mui/material" "$file" 2>/dev/null; then
        echo "✅ CONVERTED: $file"
        return 0
    else
        echo "❌ NOT CONVERTED: $file"
        return 1
    fi
}

# Function to count Tailwind classes in a file
count_tailwind() {
    local file=$1
    local count=$(grep -o 'className="[^"]*"' "$file" 2>/dev/null | wc -l)
    echo "   Tailwind classes found: $count"
}

# Function to analyze a file
analyze_file() {
    local file=$1
    echo ""
    echo "Analyzing: $file"
    check_converted "$file"
    count_tailwind "$file"
    
    # Count lines
    local lines=$(wc -l < "$file" 2>/dev/null)
    echo "   Total lines: $lines"
    
    # Check for modals
    if grep -q "fixed inset-0" "$file" 2>/dev/null; then
        echo "   ⚠️  Contains custom modal (should use Dialog)"
    fi
    
    # Check for buttons
    local buttons=$(grep -c "<button" "$file" 2>/dev/null)
    if [ "$buttons" -gt 0 ]; then
        echo "   📊 Buttons to convert: $buttons"
    fi
    
    # Check for inputs
    local inputs=$(grep -c "<input" "$file" 2>/dev/null)
    if [ "$inputs" -gt 0 ]; then
        echo "   📊 Inputs to convert: $inputs"
    fi
}

echo "Checking Admin Pages..."
echo "======================"
find frontend/src/app/\[locale\]/admin -name "page.tsx" -type f | while read file; do
    analyze_file "$file"
done

echo ""
echo "Checking Customer Pages..."
echo "========================="
find frontend/src/app/\[locale\]/r -name "page.tsx" -type f | while read file; do
    analyze_file "$file"
done

echo ""
echo "Checking Components..."
echo "====================="
find frontend/src/components -name "*.tsx" -type f | while read file; do
    analyze_file "$file"
done

echo ""
echo "===== Conversion Summary ====="
echo ""

# Count total converted vs not converted
converted=0
not_converted=0

all_files=$(find frontend/src/app -name "page.tsx" -type f 2>/dev/null)
for file in $all_files; do
    if grep -q "@mui/material" "$file" 2>/dev/null; then
        ((converted++))
    else
        ((not_converted++))
    fi
done

echo "Pages Converted: $converted"
echo "Pages Remaining: $not_converted"
echo "Total Progress: $converted / $((converted + not_converted))"

percentage=$((converted * 100 / (converted + not_converted)))
echo "Percentage Complete: $percentage%"
