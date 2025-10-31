#!/bin/bash

# ================================
# GSA AUTOMOTIVE - BUILD METRICS TRACKER
# ================================
# Rastreia tempo de cada etapa do build e identifica gargalos
# Uso: ./scripts/build-metrics.sh <step_name> <command>
# Exemplo: ./scripts/build-metrics.sh "npm_install" "npm install"

set -e  # Exit on error

# Configuration
METRICS_DIR="logs"
METRICS_FILE="$METRICS_DIR/build-metrics-$(date +%Y%m%d-%H%M%S).json"
SUMMARY_FILE="$METRICS_DIR/build-metrics-summary.json"
SLOW_THRESHOLD=60  # Seconds (1 minute)

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Ensure logs directory exists
mkdir -p "$METRICS_DIR"

# Function to format duration
format_duration() {
    local total_seconds=$1
    local minutes=$((total_seconds / 60))
    local seconds=$((total_seconds % 60))
    
    if [ $minutes -gt 0 ]; then
        echo "${minutes}m ${seconds}s"
    else
        echo "${seconds}s"
    fi
}

# Function to track a build step
track_step() {
    local step_name=$1
    shift
    local command="$@"
    
    echo -e "${BLUE}⏱️  Tracking: ${step_name}${NC}"
    echo -e "${BLUE}Command: ${command}${NC}"
    
    local start_time=$(date +%s)
    local start_iso=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
    
    # Execute command and capture exit code
    set +e
    eval "$command"
    local exit_code=$?
    set -e
    
    local end_time=$(date +%s)
    local end_iso=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
    local duration=$((end_time - start_time))
    local duration_formatted=$(format_duration $duration)
    
    # Determine status
    local status="success"
    local status_symbol="✅"
    if [ $exit_code -ne 0 ]; then
        status="failed"
        status_symbol="❌"
    elif [ $duration -gt $SLOW_THRESHOLD ]; then
        status="slow"
        status_symbol="⚠️"
    fi
    
    # Print result
    echo -e "${status_symbol} ${step_name}: ${duration_formatted}"
    if [ $duration -gt $SLOW_THRESHOLD ]; then
        echo -e "${YELLOW}⚠️  Warning: This step took longer than ${SLOW_THRESHOLD}s${NC}"
    fi
    echo ""
    
    # Return original exit code
    return $exit_code
}

# Function to save metrics to JSON
save_metrics() {
    local step_name=$1
    local duration=$2
    local status=$3
    local command=$4
    
    # Create JSON entry
    cat > "$METRICS_FILE" <<EOF
{
  "timestamp": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")",
  "step": "$step_name",
  "duration_seconds": $duration,
  "duration_formatted": "$(format_duration $duration)",
  "status": "$status",
  "command": "$command",
  "is_slow": $([ $duration -gt $SLOW_THRESHOLD ] && echo "true" || echo "false"),
  "threshold_seconds": $SLOW_THRESHOLD,
  "hostname": "$(hostname)",
  "user": "$(whoami)"
}
EOF
    
    echo -e "${GREEN}✓ Metrics saved to: $METRICS_FILE${NC}"
}

# Function to calculate averages from historical data
calculate_averages() {
    echo -e "\n${BLUE}📊 Calculating historical averages...${NC}\n"
    
    # Find all metrics files from last 7 days
    local metrics_files=$(find "$METRICS_DIR" -name "build-metrics-*.json" -type f -mtime -7 2>/dev/null || true)
    
    if [ -z "$metrics_files" ]; then
        echo -e "${YELLOW}No historical metrics found${NC}"
        return
    fi
    
    # Group by step name and calculate averages
    declare -A step_totals
    declare -A step_counts
    declare -A step_slowest
    
    while IFS= read -r file; do
        if [ -f "$file" ]; then
            local step=$(grep -oP '"step":\s*"\K[^"]+' "$file" 2>/dev/null || echo "unknown")
            local duration=$(grep -oP '"duration_seconds":\s*\K[0-9]+' "$file" 2>/dev/null || echo "0")
            
            if [ "$step" != "unknown" ] && [ "$duration" != "0" ]; then
                step_totals[$step]=$((${step_totals[$step]:-0} + duration))
                step_counts[$step]=$((${step_counts[$step]:-0} + 1))
                
                # Track slowest
                if [ $duration -gt ${step_slowest[$step]:-0} ]; then
                    step_slowest[$step]=$duration
                fi
            fi
        fi
    done <<< "$metrics_files"
    
    # Display results
    echo "┌─────────────────────────────┬──────────┬──────────┬──────────┐"
    echo "│ Step                        │ Avg Time │ Slowest  │ Builds   │"
    echo "├─────────────────────────────┼──────────┼──────────┼──────────┤"
    
    for step in "${!step_counts[@]}"; do
        local avg=$((${step_totals[$step]} / ${step_counts[$step]}))
        local avg_formatted=$(format_duration $avg)
        local slowest_formatted=$(format_duration ${step_slowest[$step]})
        local count=${step_counts[$step]}
        
        # Colorize if slow
        local color=$NC
        if [ $avg -gt $SLOW_THRESHOLD ]; then
            color=$YELLOW
        fi
        
        printf "${color}│ %-27s │ %8s │ %8s │ %8d │${NC}\n" \
            "$step" "$avg_formatted" "$slowest_formatted" "$count"
    done
    
    echo "└─────────────────────────────┴──────────┴──────────┴──────────┘"
    
    # Save summary
    {
        echo "{"
        echo '  "generated_at": "'$(date -u +"%Y-%m-%dT%H:%M:%SZ")'",'
        echo '  "period_days": 7,'
        echo '  "steps": {'
        
        local first=true
        for step in "${!step_counts[@]}"; do
            local avg=$((${step_totals[$step]} / ${step_counts[$step]}))
            
            if [ "$first" = true ]; then
                first=false
            else
                echo ","
            fi
            
            echo -n '    "'$step'": {'
            echo -n '"average_seconds": '$avg', '
            echo -n '"slowest_seconds": '${step_slowest[$step]}', '
            echo -n '"builds_count": '${step_counts[$step]}', '
            echo -n '"is_slow": '$([ $avg -gt $SLOW_THRESHOLD ] && echo "true" || echo "false")
            echo -n '}'
        done
        
        echo ""
        echo "  }"
        echo "}"
    } > "$SUMMARY_FILE"
    
    echo -e "\n${GREEN}✓ Summary saved to: $SUMMARY_FILE${NC}"
}

# Function to run full build with metrics
run_full_build() {
    echo -e "${BLUE}================================${NC}"
    echo -e "${BLUE}GSA AUTOMOTIVE - FULL BUILD METRICS${NC}"
    echo -e "${BLUE}================================${NC}\n"
    
    local overall_start=$(date +%s)
    local failed_steps=()
    
    # Create build session file
    local session_file="$METRICS_DIR/build-session-$(date +%Y%m%d-%H%M%S).json"
    local steps_data="["
    
    # Define build steps
    declare -A build_steps=(
        ["bun_install"]="bun install"
        ["flutter_pub_get"]="cd flutter_app && flutter pub get && cd .."
        ["flutter_gen_l10n"]="cd flutter_app && flutter gen-l10n && cd .."
        ["vite_build"]="bun run build"
    )
    
    # Execute each step with timing
    local first_step=true
    for step_name in "${!build_steps[@]}"; do
        local command="${build_steps[$step_name]}"
        
        local start=$(date +%s)
        local start_iso=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
        
        echo -e "${BLUE}⏱️  Running: ${step_name}${NC}"
        
        set +e
        eval "$command" > /dev/null 2>&1
        local exit_code=$?
        set -e
        
        local end=$(date +%s)
        local end_iso=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
        local duration=$((end - start))
        
        local status="success"
        if [ $exit_code -ne 0 ]; then
            status="failed"
            failed_steps+=("$step_name")
            echo -e "${RED}❌ ${step_name} failed${NC}"
        else
            local duration_formatted=$(format_duration $duration)
            local symbol="✅"
            if [ $duration -gt $SLOW_THRESHOLD ]; then
                symbol="⚠️"
            fi
            echo -e "${symbol} ${step_name}: ${duration_formatted}"
        fi
        
        # Add to session data
        if [ "$first_step" = false ]; then
            steps_data+=","
        fi
        first_step=false
        
        steps_data+='
    {
      "step": "'$step_name'",
      "command": "'"$command"'",
      "duration_seconds": '$duration',
      "duration_formatted": "'$(format_duration $duration)'",
      "status": "'$status'",
      "is_slow": '$([ $duration -gt $SLOW_THRESHOLD ] && echo "true" || echo "false")',
      "start_time": "'$start_iso'",
      "end_time": "'$end_iso'"
    }'
        
        echo ""
    done
    
    steps_data+='
  ]'
    
    local overall_end=$(date +%s)
    local overall_duration=$((overall_end - overall_start))
    
    # Save session file
    cat > "$session_file" <<EOF
{
  "session_id": "$(date +%Y%m%d-%H%M%S)",
  "timestamp": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")",
  "total_duration_seconds": $overall_duration,
  "total_duration_formatted": "$(format_duration $overall_duration)",
  "failed_steps": [$(printf '"%s",' "${failed_steps[@]}" | sed 's/,$//')]
  "steps": $steps_data
}
EOF
    
    # Summary
    echo -e "${BLUE}================================${NC}"
    echo -e "${BLUE}BUILD SUMMARY${NC}"
    echo -e "${BLUE}================================${NC}"
    echo -e "Total time: $(format_duration $overall_duration)"
    
    if [ ${#failed_steps[@]} -gt 0 ]; then
        echo -e "${RED}Failed steps: ${failed_steps[*]}${NC}"
    else
        echo -e "${GREEN}All steps completed successfully${NC}"
    fi
    
    echo -e "\n${GREEN}✓ Session metrics saved to: $session_file${NC}"
    
    # Show averages
    calculate_averages
}

# Main logic
case "${1:-}" in
    "track")
        if [ $# -lt 3 ]; then
            echo "Usage: $0 track <step_name> <command>"
            exit 1
        fi
        
        step_name=$2
        shift 2
        command="$@"
        
        start=$(date +%s)
        track_step "$step_name" "$command"
        exit_code=$?
        end=$(date +%s)
        duration=$((end - start))
        
        status="success"
        [ $exit_code -ne 0 ] && status="failed"
        
        save_metrics "$step_name" "$duration" "$status" "$command"
        exit $exit_code
        ;;
    
    "full-build")
        run_full_build
        ;;
    
    "averages")
        calculate_averages
        ;;
    
    "clean")
        echo "🗑️  Cleaning old metrics (>30 days)..."
        find "$METRICS_DIR" -name "build-metrics-*.json" -type f -mtime +30 -delete 2>/dev/null || true
        find "$METRICS_DIR" -name "build-session-*.json" -type f -mtime +30 -delete 2>/dev/null || true
        echo -e "${GREEN}✓ Cleanup complete${NC}"
        ;;
    
    *)
        echo "GSA Automotive - Build Metrics Tracker"
        echo ""
        echo "Usage:"
        echo "  $0 track <step_name> <command>  - Track a single build step"
        echo "  $0 full-build                    - Run full build with metrics"
        echo "  $0 averages                      - Show historical averages"
        echo "  $0 clean                         - Clean old metrics (>30 days)"
        echo ""
        echo "Examples:"
        echo "  $0 track npm_install 'npm install'"
        echo "  $0 track flutter_build 'cd flutter_app && flutter build apk'"
        echo "  $0 full-build"
        echo "  $0 averages"
        exit 1
        ;;
esac
