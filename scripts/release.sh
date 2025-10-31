#!/bin/bash

# ================================
# GSA AUTOMOTIVE - RELEASE TAGGING
# ================================
# Script para criar releases com versionamento semântico

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
CHANGELOG_FILE="CHANGELOG.md"
LOG_FILE="logs/release-$(date +%Y%m%d-%H%M%S).log"

# Functions
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a "$LOG_FILE"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" | tee -a "$LOG_FILE"
    exit 1
}

warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1" | tee -a "$LOG_FILE"
}

info() {
    echo -e "${BLUE}[INFO]${NC} $1" | tee -a "$LOG_FILE"
}

# Create logs directory
mkdir -p "logs"

# Header
echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}GSA AUTOMOTIVE - RELEASE TOOL${NC}"
echo -e "${BLUE}================================${NC}\n"

# Check if we're in a git repository
if [ ! -d .git ]; then
    error "Not a git repository. Please run this script from the project root."
fi

# Check for uncommitted changes
check_clean_working_tree() {
    if ! git diff-index --quiet HEAD -- 2>/dev/null; then
        warning "You have uncommitted changes."
        echo "Please commit or stash your changes before creating a release."
        echo ""
        git status --short
        echo ""
        read -p "Do you want to continue anyway? (yes/no): " continue_anyway
        if [ "$continue_anyway" != "yes" ]; then
            error "Release cancelled due to uncommitted changes"
        fi
    fi
}

# Get current version from latest tag
get_current_version() {
    local latest_tag=$(git describe --tags --abbrev=0 2>/dev/null || echo "")
    
    if [ -z "$latest_tag" ]; then
        echo "0.0.0"
    else
        # Remove 'v' prefix if present
        echo "${latest_tag#v}"
    fi
}

# Parse semantic version
parse_version() {
    local version=$1
    
    # Remove 'v' prefix if present
    version="${version#v}"
    
    # Split version into components
    IFS='.' read -r major minor patch <<< "$version"
    
    # Validate components
    if ! [[ "$major" =~ ^[0-9]+$ ]] || ! [[ "$minor" =~ ^[0-9]+$ ]] || ! [[ "$patch" =~ ^[0-9]+$ ]]; then
        error "Invalid version format. Use semantic versioning (e.g., 1.0.0)"
    fi
    
    echo "$major $minor $patch"
}

# Increment version
increment_version() {
    local current=$1
    local type=$2
    
    read -r major minor patch <<< "$(parse_version "$current")"
    
    case $type in
        major)
            major=$((major + 1))
            minor=0
            patch=0
            ;;
        minor)
            minor=$((minor + 1))
            patch=0
            ;;
        patch)
            patch=$((patch + 1))
            ;;
        *)
            error "Invalid version type. Use: major, minor, or patch"
            ;;
    esac
    
    echo "$major.$minor.$patch"
}

# Suggest next version
suggest_versions() {
    local current=$1
    
    echo -e "\n${YELLOW}Current version: v$current${NC}\n"
    echo "Suggested versions:"
    echo "1) PATCH - v$(increment_version "$current" patch)  (bug fixes)"
    echo "2) MINOR - v$(increment_version "$current" minor)  (new features, backwards compatible)"
    echo "3) MAJOR - v$(increment_version "$current" major)  (breaking changes)"
    echo "4) CUSTOM - specify your own version"
    echo ""
}

# Check if tag exists
tag_exists() {
    local tag=$1
    git rev-parse "$tag" >/dev/null 2>&1
}

# Generate changelog entry
generate_changelog_entry() {
    local version=$1
    local message=$2
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    
    echo ""
    echo "## v$version - $timestamp"
    echo ""
    echo "$message"
    echo ""
    
    # Get commits since last tag
    local last_tag=$(git describe --tags --abbrev=0 2>/dev/null || echo "")
    if [ -n "$last_tag" ]; then
        echo "### Changes since $last_tag:"
        echo ""
        git log "$last_tag..HEAD" --pretty=format:"- %s" --no-merges
        echo ""
    else
        echo "### Changes:"
        echo ""
        git log --pretty=format:"- %s" --no-merges --max-count=20
        echo ""
    fi
}

# Update changelog file
update_changelog() {
    local version=$1
    local message=$2
    
    log "Updating changelog..."
    
    local new_entry=$(generate_changelog_entry "$version" "$message")
    
    # Create changelog if it doesn't exist
    if [ ! -f "$CHANGELOG_FILE" ]; then
        echo "# Changelog" > "$CHANGELOG_FILE"
        echo "" >> "$CHANGELOG_FILE"
        echo "All notable changes to this project will be documented in this file." >> "$CHANGELOG_FILE"
        echo "" >> "$CHANGELOG_FILE"
    fi
    
    # Insert new entry after header
    local temp_file=$(mktemp)
    {
        head -n 4 "$CHANGELOG_FILE"
        echo "$new_entry"
        tail -n +5 "$CHANGELOG_FILE"
    } > "$temp_file"
    
    mv "$temp_file" "$CHANGELOG_FILE"
    
    log "✓ Changelog updated"
}

# Create git tag
create_tag() {
    local version=$1
    local message=$2
    local tag="v$version"
    
    # Check if tag already exists
    if tag_exists "$tag"; then
        error "Tag $tag already exists. Use a different version or delete the existing tag."
    fi
    
    log "Creating git tag $tag..."
    
    # Create annotated tag with message
    local tag_message="Release $tag

$message

Generated: $(date '+%Y-%m-%d %H:%M:%S')
"
    
    git tag -a "$tag" -m "$tag_message" || error "Failed to create tag"
    
    log "✓ Tag $tag created"
}

# Push tag to remote
push_tag() {
    local tag=$1
    
    # Check if remote exists
    if ! git remote get-url origin >/dev/null 2>&1; then
        warning "No remote 'origin' configured. Tag will not be pushed."
        return
    fi
    
    log "Pushing tag $tag to remote..."
    
    # Push tag
    if git push origin "$tag" 2>/dev/null; then
        log "✓ Tag pushed to remote"
    else
        warning "Failed to push tag to remote. You may need to push manually: git push origin $tag"
    fi
    
    # Also push the changelog update if it was committed
    if git diff --quiet HEAD~1 HEAD -- "$CHANGELOG_FILE" 2>/dev/null; then
        log "Pushing changelog update..."
        git push origin HEAD 2>/dev/null || warning "Could not push changelog update"
    fi
}

# Display release summary
show_release_summary() {
    local version=$1
    local tag="v$version"
    
    echo ""
    echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${GREEN}✓ Release $tag created successfully!${NC}"
    echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""
    echo -e "${YELLOW}Release Details:${NC}"
    echo "Tag:       $tag"
    echo "Commit:    $(git rev-parse --short HEAD)"
    echo "Date:      $(date '+%Y-%m-%d %H:%M:%S')"
    echo "Changelog: $CHANGELOG_FILE"
    echo ""
    echo -e "${YELLOW}Next steps:${NC}"
    echo "1. Verify the release: git show $tag"
    echo "2. Deploy to production: ./scripts/deploy.sh $tag"
    echo "3. Run smoke tests: ./scripts/smoke-tests.sh"
    echo ""
    echo -e "${BLUE}Log file: $LOG_FILE${NC}"
}

# Main script logic
main() {
    # Check working tree
    check_clean_working_tree
    
    # Get current version
    current_version=$(get_current_version)
    
    # Suggest versions
    suggest_versions "$current_version"
    
    # Get version choice
    read -p "Select version type (1-4): " choice
    
    case $choice in
        1)
            new_version=$(increment_version "$current_version" patch)
            ;;
        2)
            new_version=$(increment_version "$current_version" minor)
            ;;
        3)
            new_version=$(increment_version "$current_version" major)
            ;;
        4)
            read -p "Enter custom version (without 'v' prefix): " new_version
            # Validate version
            parse_version "$new_version" >/dev/null || error "Invalid version format"
            ;;
        *)
            error "Invalid choice"
            ;;
    esac
    
    # Get release message
    echo ""
    echo -e "${YELLOW}Enter release message (description of changes):${NC}"
    read -r release_message
    
    if [ -z "$release_message" ]; then
        error "Release message cannot be empty"
    fi
    
    # Confirmation
    echo ""
    echo -e "${YELLOW}Creating release v$new_version${NC}"
    echo -e "Message: $release_message"
    echo ""
    read -p "Confirm release creation? (yes/no): " confirm
    
    if [ "$confirm" != "yes" ]; then
        log "Release cancelled by user"
        exit 0
    fi
    
    # Update changelog
    update_changelog "$new_version" "$release_message"
    
    # Commit changelog if changed
    if ! git diff --quiet "$CHANGELOG_FILE"; then
        git add "$CHANGELOG_FILE"
        git commit -m "docs: update changelog for v$new_version" || warning "Could not commit changelog"
    fi
    
    # Create tag
    create_tag "$new_version" "$release_message"
    
    # Push to remote
    read -p "Push tag to remote? (yes/no): " push_confirm
    if [ "$push_confirm" = "yes" ]; then
        push_tag "v$new_version"
    else
        info "Tag not pushed. You can push it later with: git push origin v$new_version"
    fi
    
    # Show summary
    show_release_summary "$new_version"
}

# Run main function
main "$@"
